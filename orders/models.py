from django.db import models
from customers.models import Customer
from products.models import Product

class Order(models.Model):
    
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('processing', 'Processing'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]
    customer=models.ForeignKey(
        Customer,on_delete=models.PROTECT,related_name='orders'
    )
    order_date=models.DateTimeField(auto_now_add=True)
    status=models.CharField(max_length=20,choices=STATUS_CHOICES,default='pending')
    created_at=models.DateTimeField(auto_now_add=True)
    updated_at=models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Order {self.id} - {self.customer.name}"
    def get_total(self):
            
            return sum(
                item.quantity *item.price
                for item in self.item.all()
            )

class OrderItem(models.Model):
    order=models.ForeignKey(Order,on_delete=models.CASCADE,related_name='item')
    product=models.ForeignKey(Product,on_delete=models.PROTECT,related_name='order_item')
    quantity=models.PositiveIntegerField()
    price=models.DecimalField(max_digits=12,decimal_places=2)
    cost_price=models.DecimalField(max_digits=12,decimal_places=2)

    def __str__(self):
        return f"{self.product.name} - {self.quantity}"