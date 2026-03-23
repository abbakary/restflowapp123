from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
import models, schemas

router = APIRouter(prefix="/api/auth", tags=["Auth"])

@router.post("/login", response_model=schemas.AuthToken)
def login(request: schemas.LoginRequest, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == request.email).first()
    if not user or user.hashed_password != request.password:  # Simplified hash check
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return {"access_token": f"fake-jwt-{user.id}", "token_type": "bearer", "user_id": user.id, "role": user.role, "restaurant_id": user.restaurant_id}

@router.post("/pin", response_model=schemas.AuthToken)
def pin_login(request: schemas.PinLoginRequest, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.pin == request.pin).first()
    if not user:
        raise HTTPException(status_code=401, detail="Invalid PIN")
    return {"access_token": f"fake-jwt-{user.id}", "token_type": "bearer", "user_id": user.id, "role": user.role, "restaurant_id": user.restaurant_id}
