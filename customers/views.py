from rest_framework.generics import ListCreateAPIView,RetrieveAPIView,RetrieveUpdateAPIView,DestroyAPIView
from customers.models import Customer
from customers.serializers import CustomerSerializer
from rest_framework.permissions import IsAdminUser

class CustomerListCreateAPIView(ListCreateAPIView):
    permission_classes = [IsAdminUser]
    queryset=Customer.objects.all()
    serializer_class=CustomerSerializer
class CustomerDetailAPIView(RetrieveAPIView):
    permission_classes=[IsAdminUser]
    queryset=Customer.objects.all()
    serializer_class=CustomerSerializer
class CustomerUpdateAPIView(RetrieveUpdateAPIView):
    permission_classes=[IsAdminUser]
    queryset=Customer.objects.all()
    serializer_class=CustomerSerializer
class CustomerDeleteAPIView(DestroyAPIView):
    permission_classes=[IsAdminUser]
    queryset=Customer.objects.all()
    serializer_class=CustomerSerializer
