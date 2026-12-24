from rest_framework import serializers
from products.models import Product,Category

class ProductSerializer(serializers.ModelSerializer):
    class Meta:
        model=Product
        fields='__all__'

#validate prices 
    def validate_price(self, value):
        if value<=0:
            raise serializers.ValidationError({
                'message': 'Selling price must be greater than zero'
            })
        return value
    def validate_cost_price(self, value):
        if value<0:
            raise serializers.ValidationError({
                'message':'Cost price can not be negative'
            })
        return value

class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model=Category
        fields='__all__'