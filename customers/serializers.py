from rest_framework import serializers
from customers.models import Customer

class CustomerSerializer(serializers.ModelSerializer):
    class Meta:
        model=Customer
        fields='__all__'
        def validate_phone(self, value):
            if not value.isdigit():
                raise serializers.ValidationError({
                    'error':'Phone number must contain digits (0-9) only'
                })
            return value
                