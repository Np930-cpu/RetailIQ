from rest_framework.response import Response
from rest_framework.decorators import api_view,permission_classes
from rest_framework.permissions import IsAdminUser
from django.db.models import Sum,F
from orders.models import OrderItem,Order
from products.models import Product
from django.db.models.functions import TruncMonth
import pandas as pd
import numpy as np

@api_view(['GET'])
@permission_classes([IsAdminUser])
def revenue_api(request):
    revenue=OrderItem.objects.filter(order__status='completed').aggregate(revenue=Sum(F('quantity')*F('price')))
    return Response(revenue)

@api_view(['GET'])
@permission_classes([IsAdminUser])
def profit_api(request):
    profit = OrderItem.objects.filter(
        order__status='completed'
    ).aggregate(
        profit=Sum(
            (F('price') - F('cost_price')) * F('quantity')
        )
    )
    return Response(profit)

@api_view(['GET'])
@permission_classes([IsAdminUser])
def top_selling_products_api(request):
    top_sold=OrderItem.objects.filter(order__status='completed').values('product__name').annotate(total_sold=Sum(F('quantity'))).order_by('-total_sold')
    return Response(top_sold)

@api_view(['GET'])
@permission_classes([IsAdminUser])
def monthly_sales_api(request):
    monthly_sales = OrderItem.objects.filter(
        order__status='completed'
    ).annotate(
        month=TruncMonth('order__created_at')
    ).values(
        'month'
    ).annotate(
        monthly_sales=Sum(F('quantity') * F('price'))
    ).order_by('month')

    return Response(monthly_sales)

@api_view(['GET'])
@permission_classes([IsAdminUser])
def category_sales_api(request):
    category_sales=OrderItem.objects.filter(order__status='completed').values('product__category__name').annotate(category_sales=Sum(F('quantity')*F('price')))
    return Response(category_sales)

@api_view(['GET'])
@permission_classes([IsAdminUser])
def low_stock_api(request):
    low_stock=Product.objects.filter(stock_quantity__lt=F('reorder_level'))
    return Response(low_stock.values(
    'name',
    'stock_quantity',
    'reorder_level'))

@api_view(['GET'])
@permission_classes([IsAdminUser])
def sales_analysis_api(request):
    data=OrderItem.objects.filter(order__status='completed').values('product__name','quantity','price','cost_price')
    df=pd.DataFrame(data)
    if df.empty:
        return Response({'message':'No completed order found'})
    df['revenue']=df['quantity'] * df['price']
    df['cost']=df['quantity'] * df['cost_price']
    df['profit']=df['revenue'] - df['cost']
    product_sales=df.groupby('product__name')[['revenue','profit']].sum()
    product_sales = product_sales.reset_index()
    product_sales=product_sales.to_dict(orient='records')
    total_revenue=df['revenue'].sum()
    total_cost=df['cost'].sum()
    total_profit=df['profit'].sum()
    return Response({
        'total_revenue': total_revenue,
        'total_cost': total_cost,
        'total_profit': total_profit,
        'product_sales':product_sales})

@api_view(['GET'])
@permission_classes([IsAdminUser])
def average_order_value_api(request):
    total_order=Order.objects.filter(status='completed').count()
    if total_order ==0:
        return Response({'message':'No completed order'})
    total_revenue = OrderItem.objects.filter(order__status='completed').aggregate(
        revenue=Sum(F('quantity') * F('price')))['revenue'] 
    average_order_value=total_revenue/ total_order
    return Response({
    'total_orders': total_order,
    'total_revenue': total_revenue,
    'average_order_value': average_order_value})

@api_view(['GET'])
@permission_classes([IsAdminUser])
def completed_sales(request):
    completed_sales=OrderItem.objects.filter(order__status='completed').values('quantity','price') 
    df=pd.DataFrame(completed_sales)
    if df.empty:
        return Response({'message': 'No completed sales found'})
    df['revenue']=df['quantity'] * df['price']
    sales_array=np.array(df['revenue'])
    average_sales=np.average(sales_array)
    maximum_sales=np.max(sales_array)
    minimum_sales=np.min(sales_array)
    sales_std=np.std(sales_array)
    return Response({
        'average_sales':average_sales,
        'maximum_sales':maximum_sales,
        'minimum_sales':minimum_sales,
        'sales_std':sales_std
    })

#Total Inventory value

@api_view(['GET'])
@permission_classes([IsAdminUser])
def inventory_summary_api(request):
    data=Product.objects.values('name','stock_quantity','cost_price')
    df=pd.DataFrame(data)
    if df.empty:
        return Response({'message': 'No products found'})
    df['inventory_value'] = df['stock_quantity'] * df['cost_price']
    total_inventory_value=df['inventory_value'].sum()
    product_inventory = df.to_dict(orient='records')
    total_products=Product.objects.count()
    low_stock = Product.objects.filter(
    stock_quantity__lt=F('reorder_level')).count()
    return Response({
        'total_inventory_value':total_inventory_value,
        'product_inventory':product_inventory,
        'total_products':total_products,
        'low_stock':low_stock})

@api_view(['GET'])
@permission_classes([IsAdminUser])
def out_of_stock_api(request):
    out_of_stock = Product.objects.filter(stock_quantity=0).values('id','name','stock_quantity')
    return Response(list(out_of_stock))