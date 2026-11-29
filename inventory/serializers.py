from rest_framework import serializers
from inventory.models import StockMovement

class StockSerializer(serializers.ModelSerializer):
    class Meta:
        model=StockMovement
        fields='__all__'
        read_only_fields= fields
    