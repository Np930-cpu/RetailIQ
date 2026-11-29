from rest_framework.generics import ListCreateAPIView,RetrieveAPIView,RetrieveUpdateAPIView
from orders.models import Order
from inventory.models import StockMovement
from products.models import Product
from django.db import transaction
from orders.serializers import OrderSerializer
from rest_framework.decorators import api_view,permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAdminUser
from rest_framework import serializers

class OrderCreateAPIView(ListCreateAPIView):
    permission_classes=[IsAdminUser]
    queryset=Order.objects.select_related('customer').prefetch_related('item')
    serializer_class=OrderSerializer
class OrderDetailAPIView(RetrieveAPIView):
    permission_classes = [IsAdminUser]
    queryset=Order.objects.select_related('customer').prefetch_related('item')
    serializer_class = OrderSerializer
class OrderUpdateAPIView(RetrieveUpdateAPIView):
    permission_classes=[IsAdminUser]
    queryset=Order.objects.select_related('customer').prefetch_related('item')
    serializer_class=OrderSerializer
    def perform_update(self, serializer):
        if serializer.instance.status in ['completed', 'cancelled']:
            raise serializers.ValidationError(
                'Completed or cancelled orders cannot be edited')
        serializer.save()

@api_view(['POST'])
@permission_classes([IsAdminUser])
def complete_order(request, order_id):
    with transaction.atomic():
        try:
            order=Order.objects.select_for_update().get(id=order_id)
        except Order.DoesNotExist:
            return Response(
                {'error':'Order_id doesnotexist'},
                status=400
            )
        if order.status == 'completed' :
            return Response(
                {'error':'Order is already completed'},
                status=400
            )
        if order.status == 'cancelled':
            return Response(
                {'error':'Cancelled order cannot be completed'},
                status=400
            )
        items=order.item.all()
        if items.count()==0:
            return Response({
                'error': 'Cannot complete an order without products'
                },status=400)
        locked_products = {}
        total_requested={}
        for item in items:
            product_id=item.product_id
            total_requested[product_id] = (total_requested.get(product_id, 0) + item.quantity)

        for product_id in sorted(total_requested):
            quantity = total_requested[product_id]
            product = Product.objects.select_for_update().get(id=product_id)
            available_stock=product.stock_quantity
            locked_products[product.id] = product
            if available_stock<quantity:
                return Response(
                    {'error':f'Insufficient {product.name} stock available'},
                    status=400
                )
        for product_id in sorted(total_requested):
            quantity = total_requested[product_id]
            product = locked_products[product_id]
            product.stock_quantity=product.stock_quantity - quantity
            product.save()
            StockMovement.objects.create(
                product=product,
                movement_type='OUT',
                quantity=quantity,
                notes='Stock deducted for completed order'
            )
        order.status='completed'
        order.save()

        return Response( {
            'message':'Order completed successfully',
            'order_id':order.id,
            'order_status':order.status
        },status=200 )

@api_view(['POST'])
@permission_classes([IsAdminUser])
def cancel_order(request,order_id):
    with transaction.atomic():
        try:
            order=Order.objects.select_for_update().get(id=order_id)

        except Order.DoesNotExist:
            return Response(
                {'error':'Order_id doesnotexist'},
                status=400
            )
        if order.status=='cancelled':
            return Response({
                'error':'Order is already cancelled'
            },status=400)
        if order.status=='completed':
            items=order.item.all()
            total_requested={}
            for item in items:
                product_id=item.product_id
                total_requested[product_id] = (total_requested.get(product_id, 0) + item.quantity)
            for product_id in sorted(total_requested):
                quantity=total_requested[product_id]
                product=Product.objects.select_for_update().get(id=product_id)
                product.stock_quantity=product.stock_quantity + quantity
                product.save()
                StockMovement.objects.create(
                    product=product,
                    movement_type='IN',
                    quantity=quantity,
                    notes='Stock restored for cancelled order'
                )
        order.status='cancelled'
        order.save()
    return Response({
    'message': 'Order cancelled successfully',
    'order_id': order.id,
    'order_status': order.status }, status=200)
                