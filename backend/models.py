from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

class Restaurant(Base):
    __tablename__ = "restaurants"
    id = Column(String, primary_key=True, index=True)
    name = Column(String)
    email = Column(String, nullable=True)  # Restaurant contact email
    phone = Column(String, nullable=True)  # Restaurant contact phone
    address = Column(String, nullable=True)
    airpay_account_id = Column(String, nullable=True)  # Airpay sub-account ID
    payment_status = Column(String, default="pending")  # 'pending', 'active', 'failed'
    customer_portal_url = Column(String, nullable=True, unique=True, index=True)  # e.g., 'restaurant-name-unique'
    logo_url = Column(String, nullable=True)  # URL to restaurant logo
    created_at = Column(DateTime, default=datetime.utcnow)

class User(Base):
    __tablename__ = "users"
    id = Column(String, primary_key=True, index=True)
    restaurant_id = Column(String, ForeignKey("restaurants.id"), nullable=True) # Nullable for SysAdmins
    name = Column(String)
    email = Column(String, unique=True, index=True)
    role = Column(String) # 'sysadmin', 'admin', 'reception', 'kitchen', 'customer'
    pin = Column(String, nullable=True)
    hashed_password = Column(String)
    phone = Column(String, nullable=True) # For customers
    created_at = Column(DateTime, default=datetime.utcnow)

class RestaurantTable(Base):
    __tablename__ = "tables"
    id = Column(String, primary_key=True, index=True)
    restaurant_id = Column(String, ForeignKey("restaurants.id"))
    name = Column(String)
    capacity = Column(Integer)
    status = Column(String)
    current_order_id = Column(String, nullable=True)
    position_row = Column(Integer)
    position_col = Column(Integer)
    seats = Column(Integer, default=4)

class MenuItem(Base):
    __tablename__ = "menu_items"
    id = Column(String, primary_key=True, index=True)
    restaurant_id = Column(String, ForeignKey("restaurants.id"))
    name = Column(String)
    price = Column(Float)
    category = Column(String)
    description = Column(String, nullable=True)
    available = Column(Boolean, default=True)
    image_url = Column(String, nullable=True)

class Order(Base):
    __tablename__ = "orders"
    id = Column(String, primary_key=True, index=True)
    restaurant_id = Column(String, ForeignKey("restaurants.id"))
    customer_id = Column(String, ForeignKey("users.id"), nullable=True)  # For customer portal orders
    table_id = Column(String, nullable=True)  # Nullable for delivery/pickup
    table_name = Column(String, nullable=True)  # Nullable for delivery/pickup
    customer_count = Column(Integer, nullable=True)
    order_type = Column(String, default="dine-in")  # 'dine-in', 'delivery', 'pickup'
    delivery_address = Column(String, nullable=True)  # For delivery orders
    customer_phone = Column(String, nullable=True)  # For delivery/pickup orders
    approval_status = Column(String, default="pending")  # 'pending', 'approved', 'rejected'
    approval_notes = Column(String, nullable=True)  # Reception notes on approval/rejection
    status = Column(String)
    subtotal = Column(Float, default=0.0)
    tax = Column(Float, default=0.0)
    total = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    prepared_at = Column(DateTime, nullable=True)
    paid_at = Column(DateTime, nullable=True)
    items_modified_at = Column(DateTime, nullable=True)
    approved_at = Column(DateTime, nullable=True)  # When reception approved the order
    rejected_at = Column(DateTime, nullable=True)  # When reception rejected the order

    items = relationship("OrderItem", back_populates="order", cascade="all, delete-orphan")

class OrderItem(Base):
    __tablename__ = "order_items"
    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(String, ForeignKey("orders.id"))
    menu_item_id = Column(String, ForeignKey("menu_items.id"))
    quantity = Column(Integer)
    notes = Column(String, nullable=True)
    
    order = relationship("Order", back_populates="items")
    menu_item = relationship("MenuItem")

class Payment(Base):
    __tablename__ = "payments"
    id = Column(String, primary_key=True, index=True)
    restaurant_id = Column(String, ForeignKey("restaurants.id"))
    order_id = Column(String)
    amount = Column(Float)
    platform_fee = Column(Float, default=0.0)  # Platform commission (e.g., 10%)
    restaurant_amount = Column(Float, default=0.0)  # Amount for restaurant
    method = Column(String)
    status = Column(String)  # 'PENDING', 'SUCCESS', 'FAILED'
    transaction_id = Column(String, nullable=True)  # Airpay transaction ID
    airpay_transaction_id = Column(String, nullable=True)  # Airpay reference
    webhook_processed = Column(String, nullable=True)  # Idempotency key
    created_at = Column(DateTime, default=datetime.utcnow)

class Notification(Base):
    __tablename__ = "notifications"
    id = Column(String, primary_key=True, index=True)
    restaurant_id = Column(String, ForeignKey("restaurants.id"))
    title = Column(String)
    message = Column(String)
    type = Column(String)  # 'order', 'payment', 'system'
    read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
