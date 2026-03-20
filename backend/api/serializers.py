from rest_framework import serializers
from .models import User, RestaurantTable, MenuItem, Order, OrderItem, Category, RestaurantSetting
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth.hashers import make_password

# 1. Menu Serializer (Straightforward translation)
class MenuItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = MenuItem
        fields = ['id', 'name', 'description', 'price', 'is_veg', 'is_available', 'category']

# 2. Table Serializer
class RestaurantTableSerializer(serializers.ModelSerializer):
    class Meta:
        model = RestaurantTable
        fields = '__all__'

# 3. Order Item Serializer (The individual dishes)
class OrderItemSerializer(serializers.ModelSerializer):
    menu_item_name = serializers.ReadOnlyField(source='menu_item.name')
    order_type = serializers.ReadOnlyField(source='order.order_type')
    
    class Meta:
        model = OrderItem
        # ADDED 'order' and 'menu_item' so React can link them!
        fields = ['id', 'order', 'menu_item', 'menu_item_name', 'quantity', 'status', 'order_type']

# 4. Main Order Serializer (The running tab / Kitchen Ticket)
class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    table_number = serializers.CharField(source='table.table_number', read_only=True)

    class Meta:
        model = Order
        # Make sure 'customer_name' is NOT in this list below!
        fields = ['id', 'table', 'table_number', 'order_type', 'status', 'payment_method', 'subtotal', 'created_at', 'items']
        
# 5. User Profile Serializer (For the profile page you wanted!)
class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        # We don't include password here; we will handle that separately!
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'role']
        
class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = '__all__'

class RestaurantSettingSerializer(serializers.ModelSerializer):
    class Meta:
        model = RestaurantSetting
        fields = '__all__'        

# 6. Custom Login Serializer
class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        # Run the standard password check
        data = super().validate(attrs)
        
        # Add our custom user data to the payload that gets sent to React!
        data['user'] = {
            'id': self.user.id,
            'username': self.user.username,
            'role': self.user.role,
            'first_name': self.user.first_name,
        }
        return data        