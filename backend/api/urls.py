from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import MenuItemViewSet, RestaurantTableViewSet, OrderViewSet, OrderItemViewSet, UserViewSet, RegisterStaffView
from .views import CategoryViewSet, RestaurantSettingViewSet

# Import the custom JWT Login View
from rest_framework_simplejwt.views import TokenRefreshView
from .serializers import CustomTokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView

# Create a custom view on the fly using our custom serializer
class CustomLoginView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

router = DefaultRouter()
router.register(r'menu', MenuItemViewSet, basename='menu')
router.register(r'tables', RestaurantTableViewSet, basename='tables')
router.register(r'orders', OrderViewSet, basename='orders')
router.register(r'order-items', OrderItemViewSet, basename='order-items')
router.register(r'users', UserViewSet, basename='users') # The new Profile endpoint!
router.register(r'categories', CategoryViewSet, basename='categories')
router.register(r'settings', RestaurantSettingViewSet, basename='settings')

urlpatterns = [
    # 🔐 Our new Authentication Endpoints
    path('auth/login/', CustomLoginView.as_view(), name='token_obtain_pair'),
    path('auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    
    path('auth/register/', RegisterStaffView.as_view(), name='register_staff'),

    # 🍽️ Our existing API Endpoints
    path('', include(router.urls)),
]