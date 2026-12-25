from django.conf import settings
from django.db import models
from django.utils import timezone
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


class Receipt(models.Model):
    order = models.OneToOneField(
        Order, on_delete=models.PROTECT, related_name='receipt'
    )
    receipt_number = models.CharField(
        max_length=40, unique=True, editable=False
    )
    issued_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='issued_receipts',
    )
    issued_at = models.DateTimeField(auto_now_add=True)
    reprint_count = models.PositiveIntegerField(default=0)
    last_printed_at = models.DateTimeField(null=True, blank=True)

    def save(self, *args, **kwargs):
        if not self.receipt_number and self.order_id:
            year = (
                self.order.order_date.year
                if self.order and self.order.order_date
                else timezone.now().year
            )
            self.receipt_number = f"RQ-{year}-{self.order_id:06d}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.receipt_number} - Order {self.order_id}"
