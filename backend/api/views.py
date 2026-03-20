from rest_framework import viewsets
from .models import RestaurantTable, MenuItem, Order, OrderItem, User
from .serializers import RestaurantTableSerializer, MenuItemSerializer, OrderSerializer, OrderItemSerializer, UserProfileSerializer
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from django.contrib.auth.hashers import make_password
from .models import Category, RestaurantSetting
from .serializers import CategorySerializer, RestaurantSettingSerializer

class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer

class RestaurantSettingViewSet(viewsets.ModelViewSet):
    queryset = RestaurantSetting.objects.all()
    serializer_class = RestaurantSettingSerializer

# 1. Menu View
class MenuItemViewSet(viewsets.ModelViewSet):
    # This automatically grabs all menu items from the database
    queryset = MenuItem.objects.all()
    serializer_class = MenuItemSerializer

    # Optional: We can override the query to ONLY show available items to customers
    def get_queryset(self):
        # If a customer is looking, only show them items where is_available=True
        # (We will add role-based filtering later, but this is a great start!)
        return MenuItem.objects.all()

# 2. Table View
class RestaurantTableViewSet(viewsets.ModelViewSet):
    queryset = RestaurantTable.objects.all()
    serializer_class = RestaurantTableSerializer

# 3. Order View (The Kanban Board & Running Tabs)
class OrderViewSet(viewsets.ModelViewSet):
    # Grabs all orders, ordering them by the newest first (Fixed the typo here!)
    queryset = Order.objects.all().order_by('-created_at') 
    serializer_class = OrderSerializer
    
class OrderItemViewSet(viewsets.ModelViewSet):
    queryset = OrderItem.objects.all()
    serializer_class = OrderItemSerializer    

class UserViewSet(viewsets.ModelViewSet):
    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'ADMIN':
            return User.objects.all()
        return User.objects.filter(id=user.id)      

    # 🚀 NEW: Secure the update right before it saves!
    def perform_update(self, serializer):
        if self.request.user.role != 'ADMIN':
            # If a normal user tries to hack their role, force it to stay the same
            serializer.save(role=self.get_object().role)
        else:
            # Admins can save everything normally
            serializer.save()    
    
# 🚀 SECURE STAFF REGISTRATION
class RegisterStaffView(APIView):
    # We leave this open to the public so they can see the form, 
    # but the logic inside acts as the bouncer!
    permission_classes = [] 

    def post(self, request):
        secret_code = request.data.get('secret_code')
        
        # 🔥 PULL THE CODE DYNAMICALLY FROM THE DATABASE
        settings = RestaurantSetting.objects.first()
        valid_code = settings.manager_invite_code if settings else 'DARSHANA2026'
        
        if secret_code != valid_code:
            return Response({'error': 'Access Denied: Invalid Manager Invite Code.'}, status=status.HTTP_403_FORBIDDEN)

        username = request.data.get('username')
        password = request.data.get('password')
        first_name = request.data.get('first_name')
        role = request.data.get('role')
    
        # 2. Prevent duplicate usernames
        if User.objects.filter(username=username).exists():
            return Response({'error': 'Username is already taken.'}, status=status.HTTP_400_BAD_REQUEST)

        # 3. Securely create the user and hash the password
        user = User.objects.create(
            username=username,
            password=make_password(password), # ALWAYS hash passwords in Django!
            first_name=first_name,
            role=role,
            is_staff=True # Marks them as a staff member
        )
        
        return Response({'success': 'Welcome to the team! Account created.'}, status=status.HTTP_201_CREATED)    