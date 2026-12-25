from django.conf import settings
from django.db import transaction
from rest_framework import serializers
from orders.models import Order, OrderItem, Receipt
from products.models import Product


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = '__all__'
        read_only_fields = ['order','price','cost_price']


class OrderSerializer(serializers.ModelSerializer):
    total = serializers.SerializerMethodField()
    items = OrderItemSerializer(many=True, source='item')
    receipt_number = serializers.SerializerMethodField()

    class Meta:
        model = Order
        read_only_fields = ['status', 'receipt_number']
        fields = [
            'id', 'customer', 'order_date', 'status',
            'created_at', 'updated_at', 'items', 'total', 'receipt_number'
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

    def get_receipt_number(self, obj):
        try:
            return obj.receipt.receipt_number
        except Receipt.DoesNotExist:
            return None


class ReceiptSerializer(serializers.ModelSerializer):
    order_id = serializers.IntegerField(source='order.id', read_only=True)
    order_date = serializers.DateTimeField(source='order.order_date', read_only=True)
    order_status = serializers.CharField(source='order.status', read_only=True)
    store = serializers.SerializerMethodField()
    customer = serializers.SerializerMethodField()
    staff_member = serializers.SerializerMethodField()
    items = serializers.SerializerMethodField()
    subtotal = serializers.SerializerMethodField()
    grand_total = serializers.SerializerMethodField()

    class Meta:
        model = Receipt
        fields = [
            'id',
            'receipt_number',
            'issued_at',
            'reprint_count',
            'last_printed_at',
            'order_id',
            'order_date',
            'order_status',
            'store',
            'customer',
            'staff_member',
            'items',
            'subtotal',
            'grand_total',
        ]
        read_only_fields = fields

    def get_store(self, obj):
        return {
            'name': getattr(settings, 'STORE_NAME', 'RetailQ') or 'RetailQ',
            'address': getattr(settings, 'STORE_ADDRESS', ''),
            'phone': getattr(settings, 'STORE_PHONE', ''),
            'email': getattr(settings, 'STORE_EMAIL', ''),
            'thank_you_message': getattr(
                settings, 'STORE_RECEIPT_FOOTER', 'Thank you for shopping with us!'
            ),
        }

    def get_customer(self, obj):
        c = obj.order.customer
        return {
            'id': c.id,
            'name': c.name,
            'phone': c.phone,
            'email': c.email,
            'address': c.address,
        }

    def get_staff_member(self, obj):
        user = obj.issued_by
        if not user:
            return None
        full_name = user.get_full_name().strip()
        return {
            'id': user.id,
            'username': user.username,
            'full_name': full_name or user.username,
        }

    def get_items(self, obj):
        order_items = obj.order.item.select_related('product').order_by('id')
        return [
            {
                'id': item.id,
                'product_id': item.product_id,
                'product_name': item.product.name,
                'product_sku': item.product.sku,
                'quantity': item.quantity,
                'unit_price': str(item.price),
                'line_total': str(item.quantity * item.price),
            }
            for item in order_items
        ]

    def get_subtotal(self, obj):
        return str(obj.order.get_total())

    def get_grand_total(self, obj):
        return str(obj.order.get_total())
