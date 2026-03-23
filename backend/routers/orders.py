from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload
from typing import List
import uuid
from datetime import datetime

from database import get_db
from websocket_manager import manager
import models, schemas

from auth_utils import verify_restaurant

router = APIRouter(prefix="/api/orders", tags=["Orders"])

@router.get("", response_model=List[schemas.Order])
def get_orders(db: Session = Depends(get_db), restaurant_id: str = Depends(verify_restaurant)):
    return db.query(models.Order)\
        .options(joinedload(models.Order.items).joinedload(models.OrderItem.menu_item))\
        .filter(models.Order.restaurant_id == restaurant_id)\
        .order_by(models.Order.created_at.desc())\
        .all()

@router.get("/active", response_model=List[schemas.Order])
def get_active_orders(db: Session = Depends(get_db), restaurant_id: str = Depends(verify_restaurant)):
    return db.query(models.Order)\
        .options(joinedload(models.Order.items).joinedload(models.OrderItem.menu_item))\
        .filter(models.Order.restaurant_id == restaurant_id)\
        .filter(models.Order.status != "paid")\
        .filter(models.Order.status != "cancelled")\
        .all()

@router.get("/{order_id}", response_model=schemas.Order)
def get_order(order_id: str, db: Session = Depends(get_db), restaurant_id: str = Depends(verify_restaurant)):
    order = db.query(models.Order)\
        .options(joinedload(models.Order.items).joinedload(models.OrderItem.menu_item))\
        .filter(models.Order.restaurant_id == restaurant_id)\
        .filter(models.Order.id == order_id)\
        .first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order

@router.post("", response_model=schemas.Order)
async def create_order(order_data: schemas.OrderCreate, db: Session = Depends(get_db), restaurant_id: str = Depends(verify_restaurant)):
    db_order = models.Order(
        id=str(uuid.uuid4()),
        restaurant_id=restaurant_id,
        table_id=order_data.table_id,
        table_name=order_data.table_name,
        customer_count=order_data.customer_count,
        status=order_data.status,
        subtotal=order_data.subtotal,
        tax=order_data.tax,
        total=order_data.total
    )
    db.add(db_order)
    
    for item in order_data.items:
        db_item = models.OrderItem(
            order_id=db_order.id,
            menu_item_id=item.menu_item_id,
            quantity=item.quantity,
            notes=item.notes
        )
        db.add(db_item)
        
    table = db.query(models.RestaurantTable).filter(models.RestaurantTable.restaurant_id == restaurant_id).filter(models.RestaurantTable.id == order_data.table_id).first()
    if table:
        table.status = "occupied"
        table.current_order_id = db_order.id
        
    db.commit()
    
    # Refresh with eager loading to avoid ResponseValidationError
    refreshed_order = db.query(models.Order)\
        .options(joinedload(models.Order.items).joinedload(models.OrderItem.menu_item))\
        .filter(models.Order.id == db_order.id)\
        .first()
    
    await manager.broadcast_update({"type": "NEW_ORDER", "order_id": db_order.id})
    return refreshed_order

@router.patch("/{order_id}", response_model=schemas.Order)
async def update_order_status(order_id: str, updates: schemas.OrderUpdate, db: Session = Depends(get_db), restaurant_id: str = Depends(verify_restaurant)):
    db_order = db.query(models.Order).filter(models.Order.restaurant_id == restaurant_id).filter(models.Order.id == order_id).first()
    if not db_order:
        raise HTTPException(status_code=404, detail="Order not found")
        
    if updates.status:
        db_order.status = updates.status
        if updates.status == "preparing":
            db_order.prepared_at = datetime.utcnow()
            
    db.commit()
    
    # Refresh with eager loading
    refreshed_order = db.query(models.Order)\
        .options(joinedload(models.Order.items).joinedload(models.OrderItem.menu_item))\
        .filter(models.Order.id == order_id)\
        .first()
        
    await manager.broadcast_update({"type": "ORDER_STATUS_CHANGED", "order_id": db_order.id, "status": db_order.status})
    return refreshed_order

@router.patch("/{order_id}/items", response_model=schemas.Order)
async def update_order_items(order_id: str, updates: schemas.OrderUpdateItems, db: Session = Depends(get_db), restaurant_id: str = Depends(verify_restaurant)):
    db_order = db.query(models.Order).filter(models.Order.restaurant_id == restaurant_id).filter(models.Order.id == order_id).first()
    if not db_order:
        raise HTTPException(status_code=404, detail="Order not found")
        
    db.query(models.OrderItem).filter(models.OrderItem.order_id == order_id).delete()
    
    for item in updates.items:
        db_item = models.OrderItem(
            order_id=order_id,
            menu_item_id=item.menu_item_id,
            quantity=item.quantity,
            notes=item.notes
        )
        db.add(db_item)
        
    db_order.items_modified_at = datetime.utcnow()
    db_order.updated_at = datetime.utcnow()
    
    subtotal = sum([db.query(models.MenuItem).get(i.menu_item_id).price * i.quantity for i in updates.items])
    db_order.subtotal = subtotal
    db_order.tax = subtotal * 0.1
    db_order.total = subtotal * 1.1
    
    db.commit()
    
    # Refresh with eager loading
    refreshed_order = db.query(models.Order)\
        .options(joinedload(models.Order.items).joinedload(models.OrderItem.menu_item))\
        .filter(models.Order.id == order_id)\
        .first()
        
    await manager.broadcast_update({"type": "ORDER_ITEMS_UPDATED", "order_id": db_order.id})
    return refreshed_order
