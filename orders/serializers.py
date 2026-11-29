
from rest_framework import serializers
from orders.models import Order, OrderItem
from django.db import transaction
from products.models import Product


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = '__all__'
        read_only_fields = ['order','price','cost_price']


class OrderSerializer(serializers.ModelSerializer):
    total = serializers.SerializerMethodField()
    items = OrderItemSerializer(many=True, source='item')

    class Meta:
        model = Order
        read_only_fields = ['status']
        fields = [
            'id', 'customer', 'order_date', 'status',
            'created_at', 'updated_at', 'items', 'total'
        ]
        extra_kwargs = {'customer': {'required': True}}

    def create(self, validated_data):
        with transaction.atomic():
            items_data = validated_data.pop('item')

            total_requested = {}

            for item in items_data:
                product_id = item['product'].id
                total_requested[product_id] = (
                    total_requested.get(product_id, 0)
                    + item['quantity']
                )

            for product_id in sorted(total_requested):
                quantity = total_requested[product_id]
                product = Product.objects.select_for_update().get(
                    id=product_id
                )

                if quantity > product.stock_quantity:
                    raise serializers.ValidationError(
                        {'error': f'Insufficient stock for {product.name}'}
                    )

            order = Order.objects.create(**validated_data)

            for item in items_data:
                product=item['product']
                OrderItem.objects.create(order=order,price=product.price,cost_price=product.cost_price, **item)

            return order

    def update(self, instance, validated_data):
        with transaction.atomic():

            # Lock the order row
            instance = Order.objects.select_for_update().get(
                id=instance.id
            )

            # Prevent editing completed or cancelled orders
            if instance.status in ['completed', 'cancelled']:
                raise serializers.ValidationError(
                    'Completed or cancelled orders cannot be edited'
                )

            
            items_data = validated_data.pop('item', None)

            if items_data is not None:
                total_requested = {}

                
                for item in items_data:
                    product_id = item['product'].id
                    total_requested[product_id] = (
                        total_requested.get(product_id, 0)
                        + item['quantity']
                    )

                
                for product_id in sorted(total_requested):
                    quantity = total_requested[product_id]
                    product = Product.objects.select_for_update().get(
                        id=product_id
                    )

                    if quantity > product.stock_quantity:
                        raise serializers.ValidationError(
                            {'error': f'Insufficient stock for {product.name}'}
                        )

                
                instance.item.all().delete()

                for item in items_data:
                    product = item['product']
                    OrderItem.objects.create(
                        order=instance,
                        price=product.price,cost_price=product.cost_price,**item)

            
            instance.customer = validated_data.get(
                'customer', instance.customer
            )

            instance.save()

            return instance
    def validate_quantity(self, value):
        if value<=0:
            raise serializers.ValidationError({
                'error':'Quantity must be greater than zero'
            })
        return value

    def get_total(self, obj):
        return str(obj.get_total())
