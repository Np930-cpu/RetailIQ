from django.urls import path
from customers.views import CustomerListCreateAPIView,CustomerDetailAPIView,CustomerUpdateAPIView,CustomerDeleteAPIView

urlpatterns = [
    path('',CustomerListCreateAPIView.as_view(),name='customer_list'),
    path('<int:pk>/',CustomerDetailAPIView.as_view(),name='customer_detail'),
    path('<int:pk>/update/',CustomerUpdateAPIView.as_view(),name='customer_update'),
    path('<int:pk>/delete/',CustomerDeleteAPIView.as_view(),name='customer_delete'),
]