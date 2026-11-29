from django.shortcuts import render
from rest_framework.generics import ListCreateAPIView,RetrieveAPIView,RetrieveUpdateAPIView,DestroyAPIView
from products.serializers import ProductSerializer
from products.models import Product
from rest_framework.permissions import IsAuthenticated
from rest_framework.permissions import IsAdminUser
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