from django.urls import path
from orders.views import (
    OrderCreateAPIView,
    OrderDetailAPIView,
    OrderUpdateAPIView,
    cancel_order,
    complete_order,
    order_receipt,
    reprint_receipt,
)

urlpatterns = [
    path('', OrderCreateAPIView.as_view(), name='order_create'),
    path('<int:pk>/', OrderDetailAPIView.as_view(), name='order_detail'),
    path('<int:pk>/update/', OrderUpdateAPIView.as_view(), name='order_update'),
    path('complete/<int:order_id>/', complete_order, name='complete_order'),
    path('cancel/<int:order_id>/', cancel_order, name='cancel_order'),
    path('<int:order_id>/receipt/', order_receipt, name='order_receipt'),
    path('<int:order_id>/receipt/reprint/', reprint_receipt, name='reprint_receipt'),
]
