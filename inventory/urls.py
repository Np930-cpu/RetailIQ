from django.urls import path
from inventory.views import stock_in,stock_out,stock_movement_list

urlpatterns = [
    path('stock-in/',stock_in,name='stock_in'),
    path('stock-out/',stock_out,name='stock_out'),
    path('movements/',stock_movement_list,name='stock_movement_list'),
]
