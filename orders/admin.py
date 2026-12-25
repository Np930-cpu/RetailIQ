from django.contrib import admin
from orders.models import Order, OrderItem, Receipt

class OrderAdmin(admin.ModelAdmin):
    search_fields=['customer']
    list_display=['id','customer','order_date','status','display_total']
    admin.display(description='Order_Total')
    def display_total(self,obj):
        return obj.get_total()

class OrderItemAdmin(admin.ModelAdmin):
    list_display=['id','order','product','quantity','price']


class ReceiptAdmin(admin.ModelAdmin):
    list_display = ['receipt_number', 'order', 'issued_by', 'issued_at', 'reprint_count']
    search_fields = ['receipt_number', 'order__id', 'order__customer__name']
    readonly_fields = ['receipt_number', 'issued_at', 'last_printed_at']


admin.site.register(Order,OrderAdmin)
admin.site.register(OrderItem,OrderItemAdmin)
admin.site.register(Receipt, ReceiptAdmin)
