from django.urls import path
from products.views import (
    ProductListAPIView,
    ProductDetailAPIView,
    ProductUpdateAPIView,
    ProductDestroyAPIView,
    CategoryListAPIView,
    CategoryDetailAPIView,
    CategoryUpdateAPIView,
    CategoryDestroyAPIView
)

urlpatterns = [
    path('products/',ProductListAPIView.as_view(),name='product_list'),
    path('products/<int:pk>/',ProductDetailAPIView.as_view(),name='product_detail'),
    path('products/<int:pk>/update/',ProductUpdateAPIView.as_view(),name='product_update'),
    path('products/<int:pk>/delete/',ProductDestroyAPIView.as_view(),name='product_delete'),
    path('categories/', CategoryListAPIView.as_view(), name='category_list'),
    path('categories/<int:pk>/', CategoryDetailAPIView.as_view(), name='category_detail'),
    path('categories/<int:pk>/update/', CategoryUpdateAPIView.as_view(), name='category_update'),
    path('categories/<int:pk>/delete/', CategoryDestroyAPIView.as_view(), name='category_delete'),
]
