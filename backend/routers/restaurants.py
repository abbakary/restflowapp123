from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List
import uuid
import asyncio

from database import get_db
from airpay_client import airpay_client
import models, schemas

# Ideally this would use a SysAdmin verify dependency
# from auth_utils import verify_sysadmin

router = APIRouter(prefix="/api/restaurants", tags=["Restaurants (SysAdmin)"])

@router.get("", response_model=List[schemas.Restaurant])
def get_restaurants(db: Session = Depends(get_db)):
    return db.query(models.Restaurant).all()

@router.get("/{restaurant_id}", response_model=schemas.Restaurant)
def get_restaurant(restaurant_id: str, db: Session = Depends(get_db)):
    """Public endpoint - get restaurant info by ID (used for customer portal)"""
    restaurant = db.query(models.Restaurant).filter(models.Restaurant.id == restaurant_id).first()
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    return restaurant

async def _create_airpay_account(
    restaurant_id: str,
    name: str,
    email: str,
    phone: str,
    db: Session
):
    """Background task to create Airpay sub-account"""
    try:
        result = await airpay_client.create_sub_account(
            name=name,
            email=email,
            phone=phone,
            business_id=restaurant_id
        )

        db_rest = db.query(models.Restaurant).filter(models.Restaurant.id == restaurant_id).first()
        if db_rest:
            if result.get("success"):
                db_rest.airpay_account_id = result.get("account_id")
                db_rest.payment_status = "active"
            else:
                db_rest.payment_status = "failed"
                print(f"Airpay account creation failed: {result.get('error')}")
            db.commit()
    except Exception as e:
        print(f"Background task error creating Airpay account: {e}")
        db_rest = db.query(models.Restaurant).filter(models.Restaurant.id == restaurant_id).first()
        if db_rest:
            db_rest.payment_status = "failed"
            db.commit()

@router.post("", response_model=schemas.Restaurant)
async def create_restaurant(
    restaurant: schemas.RestaurantCreate,
    db: Session = Depends(get_db),
    background_tasks: BackgroundTasks = BackgroundTasks()
):
    new_rest = models.Restaurant(
        id=str(uuid.uuid4()),
        name=restaurant.name,
        email=restaurant.email,
        phone=restaurant.phone,
        address=restaurant.address,
        payment_status="pending"  # Will be updated to 'active' or 'failed' after Airpay creation
    )
    db.add(new_rest)

    # Provision an admin user for this restaurant with provided credentials
    admin_user = models.User(
        id=str(uuid.uuid4()),
        restaurant_id=new_rest.id,
        name=f"{restaurant.name} Admin",
        email=restaurant.admin_email,
        role="admin",
        hashed_password=restaurant.admin_password,
        pin=restaurant.admin_pin
    )
    db.add(admin_user)

    db.commit()
    db.refresh(new_rest)

    # Create Airpay account in background
    background_tasks.add_task(
        _create_airpay_account,
        restaurant_id=new_rest.id,
        name=restaurant.name,
        email=restaurant.email or restaurant.admin_email,
        phone=restaurant.phone or "",
        db=db
    )

    return new_rest
@router.patch("/{restaurant_id}", response_model=schemas.Restaurant)
def update_restaurant(restaurant_id: str, restaurant: schemas.RestaurantBase, db: Session = Depends(get_db)):
    db_rest = db.query(models.Restaurant).filter(models.Restaurant.id == restaurant_id).first()
    if not db_rest:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    
    db_rest.name = restaurant.name
    db_rest.address = restaurant.address
    db.commit()
    db.refresh(db_rest)
    return db_rest

@router.delete("/{restaurant_id}")
def delete_restaurant(restaurant_id: str, db: Session = Depends(get_db)):
    db_rest = db.query(models.Restaurant).filter(models.Restaurant.id == restaurant_id).first()
    if not db_rest:
        raise HTTPException(status_code=404, detail="Restaurant not found")
    
    # Manually delete dependent data (since CASCADE might be tricky in some SQL configs)
    db.query(models.OrderItem).filter(models.OrderItem.order_id.in_(
        db.query(models.Order.id).filter(models.Order.restaurant_id == restaurant_id)
    )).delete(synchronize_session=False)
    
    db.query(models.Order).filter(models.Order.restaurant_id == restaurant_id).delete()
    db.query(models.MenuItem).filter(models.MenuItem.restaurant_id == restaurant_id).delete()
    db.query(models.RestaurantTable).filter(models.RestaurantTable.restaurant_id == restaurant_id).delete()
    db.query(models.Notification).filter(models.Notification.restaurant_id == restaurant_id).delete()
    db.query(models.User).filter(models.User.restaurant_id == restaurant_id).delete()
    
    db.delete(db_rest)
    db.commit()
    return {"message": "Restaurant and all associated data deleted successfully"}
