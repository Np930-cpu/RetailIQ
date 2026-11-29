from django.urls import path
from analytics.views import revenue_api,profit_api,top_selling_products_api,monthly_sales_api,category_sales_api,low_stock_api,sales_analysis_api
from analytics.views import average_order_value_api,completed_sales,inventory_summary_api,out_of_stock_api
urlpatterns = [
    path('revenue/',revenue_api,name='revenue'),
    path('profit/',profit_api,name='profit'),
    path('top-sold/',top_selling_products_api,name='top_sold'),
    path('monthly-sales/',monthly_sales_api,name='monthly_sales'),
    path('category-sales/',category_sales_api,name='category_sales'),
    path('low-stock/',low_stock_api,name='low_stock'),
    path('out_stock/',out_of_stock_api,name='out_of_stock'),
    path('sales-analysis/',sales_analysis_api,name='sales_analysis'),
    path('average-order/',average_order_value_api,name='average_order'),
    path('completed-sales/',completed_sales,name='completed_sales'),
    path('inventory-value/',inventory_summary_api,name='inventory_value'),

]
