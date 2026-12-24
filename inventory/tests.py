
from django.test import TestCase
from django.contrib.auth.models import User
from rest_framework.test import APIClient

from products.models import Product, Category
from inventory.models import StockMovement


class InventoryAPITestCase(TestCase):

    def setUp(self):
        self.staff = User.objects.create_user(
            username='inventory_staff',
            password='test123',
            is_staff=True
        )

        self.client = APIClient()
        self.client.force_authenticate(user=self.staff)

        self.category = Category.objects.create(
            name='Inventory Electronics'
        )

        self.product = Product.objects.create(
            name='Test Mouse',
            sku='INV-TEST-001',
            price=799,
            cost_price=450,
            stock_quantity=20,
            reorder_level=5,
            category=self.category
        )

    # STOCK IN TESTS

    def test_stock_in_success(self):
        response = self.client.post(
            '/api/inventory/stock-in/',
            {'product_id': self.product.id, 'quantity': 5},
            format='json'
        )

        self.assertEqual(response.status_code, 200)

        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 25)

        self.assertTrue(
            StockMovement.objects.filter(
                product=self.product,
                movement_type='IN',
                quantity=5
            ).exists()
        )

    def test_stock_in_without_product_id(self):
        response = self.client.post(
            '/api/inventory/stock-in/',
            {'quantity': 5},
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    def test_stock_in_without_quantity(self):
        response = self.client.post(
            '/api/inventory/stock-in/',
            {'product_id': self.product.id},
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    def test_stock_in_invalid_quantity(self):
        response = self.client.post(
            '/api/inventory/stock-in/',
            {'product_id': self.product.id, 'quantity': 'abc'},
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    def test_stock_in_zero_quantity(self):
        response = self.client.post(
            '/api/inventory/stock-in/',
            {'product_id': self.product.id, 'quantity': 0},
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    def test_stock_in_negative_quantity(self):
        response = self.client.post(
            '/api/inventory/stock-in/',
            {'product_id': self.product.id, 'quantity': -5},
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    def test_stock_in_nonexistent_product(self):
        response = self.client.post(
            '/api/inventory/stock-in/',
            {'product_id': 99999, 'quantity': 5},
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    # STOCK OUT TESTS

    def test_stock_out_success(self):
        response = self.client.post(
            '/api/inventory/stock-out/',
            {'product_id': self.product.id, 'quantity': 5},
            format='json'
        )

        self.assertEqual(response.status_code, 200)

        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 15)

        self.assertTrue(
            StockMovement.objects.filter(
                product=self.product,
                movement_type='OUT',
                quantity=5
            ).exists()
        )

    def test_stock_out_insufficient_stock(self):
        response = self.client.post(
            '/api/inventory/stock-out/',
            {'product_id': self.product.id, 'quantity': 25},
            format='json'
        )

        self.assertEqual(response.status_code, 400)

        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 20)
        self.assertEqual(StockMovement.objects.count(), 0)

    def test_stock_out_invalid_quantity(self):
        response = self.client.post(
            '/api/inventory/stock-out/',
            {'product_id': self.product.id, 'quantity': 'abc'},
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    def test_stock_out_zero_quantity(self):
        response = self.client.post(
            '/api/inventory/stock-out/',
            {'product_id': self.product.id, 'quantity': 0},
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    def test_stock_out_negative_quantity(self):
        response = self.client.post(
            '/api/inventory/stock-out/',
            {'product_id': self.product.id, 'quantity': -5},
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    def test_stock_out_nonexistent_product(self):
        response = self.client.post(
            '/api/inventory/stock-out/',
            {'product_id': 99999, 'quantity': 5},
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    # STOCK MOVEMENT TESTS

    def test_stock_movement_list(self):
        StockMovement.objects.create(
            product=self.product,
            movement_type='IN',
            quantity=5,
            notes='Test stock addition'
        )

        response = self.client.get('/api/inventory/movements/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)

    # PERMISSION TESTS

    def test_normal_user_cannot_add_stock(self):
        user = User.objects.create_user(
            username='normal_inventory_user',
            password='test123'
        )

        self.client.force_authenticate(user=user)

        response = self.client.post(
            '/api/inventory/stock-in/',
            {'product_id': self.product.id, 'quantity': 5},
            format='json'
        )

        self.assertEqual(response.status_code, 403)

    def test_normal_user_cannot_remove_stock(self):
        user = User.objects.create_user(
            username='normal_inventory_user2',
            password='test123'
        )

        self.client.force_authenticate(user=user)

        response = self.client.post(
            '/api/inventory/stock-out/',
            {'product_id': self.product.id, 'quantity': 5},
            format='json'
        )

        self.assertEqual(response.status_code, 403)

    def test_normal_user_cannot_view_movements(self):
        user = User.objects.create_user(
            username='normal_inventory_user3',
            password='test123'
        )

        self.client.force_authenticate(user=user)

        response = self.client.get('/api/inventory/movements/')

        self.assertEqual(response.status_code, 403)

    def test_unauthenticated_user_cannot_view_movements(self):
        client = APIClient()

        response = client.get('/api/inventory/movements/')

        self.assertEqual(response.status_code, 401)
