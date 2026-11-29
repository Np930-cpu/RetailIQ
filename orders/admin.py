from django.contrib import admin
from orders.models import Order,OrderItem

class OrderAdmin(admin.ModelAdmin):
    search_fields=['customer']
    list_display=['id','customer','order_date','status','display_total']
    admin.display(description='Order_Total')
    def display_total(self,obj):
        return obj.get_total()

class OrderItemAdmin(admin.ModelAdmin):
    list_display=['id','order','product','quantity','price']
admin.site.register(Order,OrderAdmin)
admin.site.register(OrderItem,OrderItemAdmin)