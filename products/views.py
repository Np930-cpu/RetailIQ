from django.shortcuts import render
from rest_framework.generics import ListCreateAPIView,RetrieveAPIView,RetrieveUpdateAPIView,DestroyAPIView
from products.serializers import ProductSerializer
from products.models import Product
from rest_framework.permissions import IsAuthenticated
from rest_framework.permissions import IsAdminUser
from products.models import Category
from products.serializers import CategorySerializer
# Create your views here.
class ProductListAPIView(ListCreateAPIView):
    queryset=Product.objects.all()
    serializer_class=ProductSerializer
    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAdminUser()]
        return [IsAuthenticated()]

class ProductDetailAPIView(RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    queryset=Product.objects.all()
    serializer_class=ProductSerializer
class ProductUpdateAPIView(RetrieveUpdateAPIView):
    permission_classes=[IsAdminUser]
    queryset=Product.objects.all()
    serializer_class=ProductSerializer
class ProductDestroyAPIView(DestroyAPIView):
    
    permission_classes=[IsAdminUser]
    queryset=Product.objects.all()
    serializer_class=ProductSerializer

class CategoryListAPIView(ListCreateAPIView):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer

    def get_permissions(self):
        if self.request.method == 'POST':
            return [IsAdminUser()]
        return [IsAuthenticated()]
class CategoryDetailAPIView(RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    queryset = Category.objects.all()
    serializer_class = CategorySerializer

class CategoryUpdateAPIView(RetrieveUpdateAPIView):
    permission_classes = [IsAdminUser]
    queryset = Category.objects.all()
    serializer_class = CategorySerializer

class CategoryDestroyAPIView(DestroyAPIView):
    permission_classes = [IsAdminUser]
    queryset = Category.objects.all()
    serializer_class = CategorySerializer