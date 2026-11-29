from django.contrib import admin
from .models import Product,Category

#CategoryAdmin

class CategoryAdmin(admin.ModelAdmin):
    search_fields=['name']
    list_display=['id','name','is_active','created_at']
    list_filter=['is_active']

#ProductAdmin

class ProductAdmin(admin.ModelAdmin):
    search_fields=['name','sku']
    list_display=['id','name','sku','price','stock_quantity','is_active']
    list_filter=['is_active','created_at']
admin.site.register(Product,ProductAdmin)
admin.site.register(Category,CategoryAdmin)
