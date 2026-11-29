from django.contrib import admin
from inventory.models import StockMovement

class StockAdmin(admin.ModelAdmin):
    list_display=['id','product','movement_type','quantity','created_at']
    list_filter=['movement_type','created_at']
    search_fields=['product__name','notes']
admin.site.register(StockMovement,StockAdmin)