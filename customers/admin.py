from django.contrib import admin
from customers.models import Customer

class CustomerAdmin(admin.ModelAdmin):
    list_display=['id','name','email','phone','is_active','created_at']
    search_fields=['name','email','phone']
    list_filter=['is_active']

admin.site.register(Customer,CustomerAdmin)