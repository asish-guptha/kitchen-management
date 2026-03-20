from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
# 1. ADD THE TWO NEW MODELS HERE:
from .models import User, MenuItem, RestaurantTable, Order, OrderItem, Category, RestaurantSetting 

class CustomUserAdmin(UserAdmin):
    fieldsets = UserAdmin.fieldsets + (
        ('Staff Permissions', {'fields': ('role',)}),
    )

admin.site.register(User, CustomUserAdmin)
admin.site.register(MenuItem)
admin.site.register(RestaurantTable)
admin.site.register(Order)
admin.site.register(OrderItem)

# 2. UNHIDE THEM IN THE PANEL:
admin.site.register(Category)
admin.site.register(RestaurantSetting)