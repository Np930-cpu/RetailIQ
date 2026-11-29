from django.urls import path
from products.views import ProductListAPIView,ProductDetailAPIView,ProductUpdateAPIView,ProductDestroyAPIView

urlpatterns = [
    path('products/',ProductListAPIView.as_view(),name='product_list'),
    path('products/<int:pk>/',ProductDetailAPIView.as_view(),name='product_detail'),
    path('products/<int:pk>/update/',ProductUpdateAPIView.as_view(),name='product_update'),
    path('products/<int:pk>/delete/',ProductDestroyAPIView.as_view(),name='product_delete'),
]
