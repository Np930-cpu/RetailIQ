from rest_framework.decorators import api_view,permission_classes
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from django.db import transaction
from products.models import Product
from inventory.models import StockMovement
from inventory.serializers import StockSerializer

@api_view(['POST'])
@permission_classes([IsAdminUser])
def stock_in(request):
    
    product_id=request.data.get('product_id')
    quantity=request.data.get('quantity')
    notes=request.data.get('notes', '')
    if not product_id or not quantity:
        return Response({'error':'Product_id and quantity are required'},
                            status=400
                            )
    try:
        quantity=int(quantity)
    except (ValueError,  TypeError):
        return Response(
            {'error':'Quantity must be valid integer'},
            status=400
        )
    if quantity<=0:
        return Response(
            {'error':'Quantity must be greater than zero'},
            status=400
        )
    with transaction.atomic():
        try:
            product = Product.objects.select_for_update().get(id=product_id)
        except Product.DoesNotExist:
            return Response(
                {'error':'Please enter correct Product_id'},
                status=400
            )
        except (ValueError, TypeError):
            return Response(
                {'error':'Invalid Product_id'},
                status=400
            )
        product.stock_quantity +=quantity
        product.save()
        StockMovement.objects.create(
            product=product,
            movement_type='IN',
            quantity=quantity,
            notes=notes
        )
    return Response(
        {'message':'Stock added Successfully',
         'product':product.name,
         'stock_quantity':product.stock_quantity},
        status=200
    )
@api_view(['POST'])
@permission_classes([IsAdminUser])
def stock_out(request):
    
    product_id=request.data.get('product_id')
    notes=request.data.get('notes', '')
    quantity=request.data.get('quantity')
    if not product_id or not quantity:
        return Response(
            {'error':'Product_id and quantity are required'},
            status=400
        )
    try:
        quantity=int(quantity)
    except (ValueError, TypeError):
        return Response(
            {'error': 'Quantity must be a valid integer'},
            status=400)
    if quantity<=0:
        return Response(
            {'error':'Quantity must be greater than zero'},
            status=400
        )
    with transaction.atomic():
        try:
            product = Product.objects.select_for_update().get(id=product_id)
        except Product.DoesNotExist:
            return Response({'error': 'Product does not exist'}, status=400)
        except (ValueError, TypeError):
            return Response({'error': 'Invalid product_id'}, status=400)
        if quantity>product.stock_quantity:
            return Response(
                {'error':'Insufficient Stock'},
                status=400
            )
        product.stock_quantity -=quantity
        product.save()
        StockMovement.objects.create(
            product=product,
            movement_type='OUT',
            quantity=quantity,
            notes=notes
        )
    return Response(
        {'message':'Stock removed successfully',
         'product':product.name,
         'stock_quantity':product.stock_quantity},
         status=200
    )
@api_view(['GET'])
@permission_classes([IsAdminUser])
def stock_movement_list(request):
    movements=StockMovement.objects.all()
    serializer=StockSerializer(movements,many=True)
    return Response(serializer.data)