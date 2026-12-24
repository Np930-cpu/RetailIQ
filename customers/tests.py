from django.test import TestCase
from django.contrib.auth.models import User
from rest_framework.test import APIClient
from customers.models import Customer


class CustomerAPITestCase(TestCase):

    def setUp(self):
        self.staff = User.objects.create_user(
            username='customer_staff',
            password='test123',
            is_staff=True
        )

        self.client = APIClient()
        self.client.force_authenticate(user=self.staff)

        self.customer = Customer.objects.create(
            name='Amit Verma',
            email='amit@example.com',
            phone='9876543210',
            address='Delhi'
        )
    def test_customer_creation(self):
        data = {
            'name': 'Rahul Sharma',
            'email': 'rahul@example.com',
            'phone': '9876543211',
            'address': 'Mumbai',
            'is_active': True
        }

        response = self.client.post('/api/customers/', data)

        self.assertEqual(response.status_code, 201)
        self.assertTrue(
            Customer.objects.filter(email='rahul@example.com').exists()
        )

    def test_customer_list(self):
        response = self.client.get('/api/customers/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)

    def test_customer_detail(self):
        response = self.client.get(
            f'/api/customers/{self.customer.id}/'
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['name'], 'Amit Verma')

    def test_customer_update(self):
        response = self.client.patch(
            f'/api/customers/{self.customer.id}/update/',
            {'name': 'Amit Kumar'}
        )

        self.assertEqual(response.status_code, 200)

        self.customer.refresh_from_db()
        self.assertEqual(self.customer.name, 'Amit Kumar')

    def test_customer_delete(self):
        response = self.client.delete(
            f'/api/customers/{self.customer.id}/delete/'
        )

        self.assertEqual(response.status_code, 204)
        self.assertFalse(
            Customer.objects.filter(id=self.customer.id).exists()
        )

    def test_invalid_customer_phone(self):
        data = {
            'name': 'Invalid User',
            'email': 'invalid@example.com',
            'phone': '98765abc',
            'address': 'Delhi',
            'is_active': True
        }

        response = self.client.post('/api/customers/', data)

        self.assertEqual(response.status_code, 400)

    def test_normal_user_cannot_access_customer_list(self):
        user = User.objects.create_user(
            username='normal_customer_user',
            password='test123'
        )

        self.client.force_authenticate(user=user)

        response = self.client.get('/api/customers/')

        self.assertEqual(response.status_code, 403)

    def test_normal_user_cannot_create_customer(self):
        user = User.objects.create_user(
            username='normal_create_user',
            password='test123'
        )

        self.client.force_authenticate(user=user)

        data = {
            'name': 'Test User',
            'email': 'testuser@example.com',
            'phone': '9876543212',
            'address': 'Delhi'
        }

        response = self.client.post('/api/customers/', data)

        self.assertEqual(response.status_code, 403)

    def test_normal_user_cannot_update_customer(self):
        user = User.objects.create_user(
            username='normal_update_user',
            password='test123'
        )

        self.client.force_authenticate(user=user)

        response = self.client.patch(
            f'/api/customers/{self.customer.id}/update/',
            {'name': 'Unauthorized Update'}
        )

        self.assertEqual(response.status_code, 403)

    def test_normal_user_cannot_delete_customer(self):
        user = User.objects.create_user(
            username='normal_delete_user',
            password='test123'
        )

        self.client.force_authenticate(user=user)

        response = self.client.delete(
            f'/api/customers/{self.customer.id}/delete/'
        )

        self.assertEqual(response.status_code, 403)

    def test_unauthenticated_user_cannot_access_customers(self):
        client = APIClient()

        response = client.get('/api/customers/')

        self.assertEqual(response.status_code, 401)