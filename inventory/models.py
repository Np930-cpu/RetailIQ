from django.db import models
from products.models import Product

class StockMovement(models.Model):
    movement_choice=[('IN','stock_in'),('OUT','stock_out')]
    product=models.ForeignKey(Product,on_delete=models.PROTECT,related_name='stock_movements')
    movement_type=models.CharField(max_length=3,choices=movement_choice)
    quantity=models.PositiveIntegerField()
    created_at=models.DateTimeField(auto_now_add=True)
    notes=models.TextField(blank=True)
    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=models.Q(quantity__gt=0),
                name='stock_movement_quantity_positive'
            )
        ]
    def __str__(self):
        return f"{self.product.name} - {self.movement_type} - {self.quantity}"