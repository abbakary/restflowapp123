from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from typing import List
import uuid
import asyncio

from database import get_db
from airpay_client import airpay_client
from portal_utils import generate_unique_portal_url, get_restaurant_by_portal_url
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
        logo_url=restaurant.logo_url,
        payment_status="pending",  # Will be updated to 'active' or 'failed' after Airpay creation
        customer_portal_url=generate_unique_portal_url(restaurant.name, db)  # Auto-generate portal URL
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

@router.get("/portal/{portal_url}", response_model=schemas.RestaurantPortalConfig)
def get_restaurant_portal_config(portal_url: str, db: Session = Depends(get_db)):
    """
    Get restaurant configuration by customer portal URL
    Used by customer portal to fetch restaurant branding and info
    """
    restaurant = get_restaurant_by_portal_url(portal_url, db)
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")

    return schemas.RestaurantPortalConfig(
        restaurant_id=restaurant.id,
        name=restaurant.name,
        logo_url=restaurant.logo_url,
        customer_portal_url=restaurant.customer_portal_url,
        address=restaurant.address,
        phone=restaurant.phone,
        email=restaurant.email
    )

@router.patch("/{restaurant_id}/logo")
def update_restaurant_logo(
    restaurant_id: str,
    logo_url: str,
    db: Session = Depends(get_db)
):
    """
    Update restaurant logo URL
    """
    db_rest = db.query(models.Restaurant).filter(models.Restaurant.id == restaurant_id).first()
    if not db_rest:
        raise HTTPException(status_code=404, detail="Restaurant not found")

    db_rest.logo_url = logo_url
    db.commit()
    db.refresh(db_rest)

    return {
        "id": db_rest.id,
        "logo_url": db_rest.logo_url,
        "message": "Logo updated successfully"
    }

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

@router.get("/portal/{portal_url}/manifest.json")
def get_portal_manifest(portal_url: str, db: Session = Depends(get_db)):
    """
    Get PWA manifest for a restaurant's customer portal.
    Provides restaurant-specific branding and configuration for the PWA.
    """
    restaurant = get_restaurant_by_portal_url(portal_url, db)
    if not restaurant:
        raise HTTPException(status_code=404, detail="Restaurant not found")

    # Construct the manifest with restaurant-specific data
    manifest = {
        "name": f"{restaurant.name} - Order Online",
        "short_name": restaurant.name[:20],  # Limit to 20 chars for mobile
        "description": f"Order your favorite meals from {restaurant.name}",
        "start_url": f"/{portal_url}/customer",
        "scope": f"/{portal_url}/",
        "display": "standalone",
        "background_color": "#f8fafc",
        "theme_color": "#1e40af",
        "orientation": "portrait-primary",
        "icons": [
            {
                "src": restaurant.logo_url or "/icon-192.png",
                "sizes": "192x192",
                "type": "image/png",
                "purpose": "any"
            },
            {
                "src": restaurant.logo_url or "/icon-512.png",
                "sizes": "512x512",
                "type": "image/png",
                "purpose": "any"
            }
        ],
        "categories": ["food", "shopping"],
        "screenshots": [
            {
                "src": restaurant.logo_url or "/icon-512.png",
                "sizes": "540x720",
                "type": "image/png",
                "form_factor": "narrow"
            }
        ]
    }

    return manifest
