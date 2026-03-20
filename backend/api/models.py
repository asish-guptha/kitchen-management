from django.db import models
from django.contrib.auth.models import AbstractUser

# 1. DYNAMIC CATEGORIES (No more hardcoded choices!)
class Category(models.Model):
    name = models.CharField(max_length=50, unique=True)
    
    def __str__(self):
        return self.name

# 2. DYNAMIC SETTINGS (Tax rate and Secret Codes)
class RestaurantSetting(models.Model):
    tax_percentage = models.DecimalField(max_digits=5, decimal_places=2, default=5.00)
    manager_invite_code = models.CharField(max_length=50, default='DARSHANA2026')
    kot_printing_enabled = models.BooleanField(default=True) # For your future request!

    def __str__(self):
        return "Global Restaurant Settings"

class User(AbstractUser):
    ROLE_CHOICES = (
        ('WAITER', 'Waiter'),
        ('KITCHEN', 'Kitchen'),
        ('ADMIN', 'Admin'),
    )
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='WAITER')

# backend/api/models.py

class RestaurantTable(models.Model):
    table_number = models.CharField(max_length=10, unique=True)
    
    # 🚀 NEW: Add the floor field with a default fallback
    floor = models.CharField(max_length=50, default='Main Floor') 
    
    qr_code_data = models.CharField(max_length=255, unique=True, blank=True, null=True)
    is_active = models.BooleanField(default=True)
    needs_help = models.BooleanField(default=False) 

    def __str__(self):
        return f"{self.floor} - Table {self.table_number}"

class MenuItem(models.Model):
    name = models.CharField(max_length=100)
    description = models.TextField(blank=True, null=True)
    price = models.DecimalField(max_digits=8, decimal_places=2)
    
    # 🔥 LINKING TO THE DYNAMIC CATEGORY TABLE
    category = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True) 
    
    is_veg = models.BooleanField(default=True)
    is_available = models.BooleanField(default=True)

    def __str__(self):
        return self.name

ORDER_TYPE_CHOICES = (('DINE_IN', 'Dine In'), ('TAKEAWAY', 'Takeaway'))
STATUS_CHOICES = (
    ('RECEIVED', 'Received'), ('PREPARING', 'Preparing'), ('READY', 'Ready'),
    ('SERVED', 'Served'), ('ACTIVE', 'Active Tab'), ('BILLED', 'Bill Requested'),
    ('COMPLETED', 'Paid & Closed')
)

class Order(models.Model):
    table = models.ForeignKey(RestaurantTable, on_delete=models.SET_NULL, null=True, blank=True)
    order_type = models.CharField(max_length=20, choices=ORDER_TYPE_CHOICES, default='DINE_IN')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='ACTIVE')
    payment_method = models.CharField(max_length=20, default='PENDING') 
    subtotal = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Order #{self.id}"

class OrderItem(models.Model):
    order = models.ForeignKey(Order, related_name='items', on_delete=models.CASCADE)
    menu_item = models.ForeignKey(MenuItem, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField(default=1)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='RECEIVED')

    def __str__(self):
        return f"{self.quantity}x {self.menu_item.name}"
    

class ActionLog(models.Model):
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    action = models.CharField(max_length=255)
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user} - {self.action}"    