from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List
import uuid
from datetime import datetime

from database import get_db
from websocket_manager import manager
import models, schemas

from auth_utils import verify_restaurant

router = APIRouter(prefix="/api/payments", tags=["Payments"])

@router.get("", response_model=List[schemas.Payment])
def get_payments(db: Session = Depends(get_db), restaurant_id: str = Depends(verify_restaurant)):
    return db.query(models.Payment).filter(models.Payment.restaurant_id == restaurant_id).order_by(models.Payment.created_at.desc()).all()

@router.post("", response_model=schemas.Payment)
async def process_payment(payment: schemas.PaymentBase, db: Session = Depends(get_db), restaurant_id: str = Depends(verify_restaurant)):
    db_payment = models.Payment(
        id=str(uuid.uuid4()),
        restaurant_id=restaurant_id,
        order_id=payment.order_id,
        amount=payment.amount,
        method=payment.method,
        status="completed"
    )
    db.add(db_payment)
    
    db_order = db.query(models.Order).filter(models.Order.restaurant_id == restaurant_id).filter(models.Order.id == payment.order_id).first()
    if db_order:
        db_order.status = "paid"
        db_order.paid_at = datetime.utcnow()
        table = db.query(models.RestaurantTable).filter(models.RestaurantTable.restaurant_id == restaurant_id).filter(models.RestaurantTable.id == db_order.table_id).first()
        if table:
            table.status = "available"
            table.current_order_id = None
            
    db.commit()
    db.refresh(db_payment)
    await manager.broadcast_update({"type": "PAYMENT_COMPLETED", "order_id": payment.order_id})
    return db_payment
