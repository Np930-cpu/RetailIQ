from django.test import TestCase
from django.contrib.auth.models import User
from rest_framework.test import APIClient
from customers.models import Customer
from products.models import Product, Category
from orders.models import Order, OrderItem
from inventory.models import StockMovement


class OrderAPITestCase(TestCase):

    def setUp(self):
        self.staff = User.objects.create_user(
            username='order_staff',
            password='test123',
            is_staff=True
        )

        self.client = APIClient()
        self.client.force_authenticate(user=self.staff)

        self.category = Category.objects.create(
            name='Electronics'
        )

        self.product = Product.objects.create(
            name='Wireless Mouse',
            sku='ORDER-TEST-001',
            price=799,
            cost_price=450,
            stock_quantity=20,
            reorder_level=5,
            category=self.category
        )

        self.customer = Customer.objects.create(
            name='Amit Verma',
            email='amit_order@example.com',
            phone='9876543210',
            address='Delhi'
        )
    def test_order_creation(self):
        data = {
            'customer': self.customer.id,
            'items': [
                {'product': self.product.id, 'quantity': 2}
            ]
        }

        response = self.client.post('/api/orders/', data, format='json')

        self.assertEqual(response.status_code, 201)
        self.assertEqual(Order.objects.count(), 1)
        self.assertEqual(OrderItem.objects.count(), 1)

        item = OrderItem.objects.get(order_id=response.data['id'])
        self.assertEqual(item.quantity, 2)
        self.assertEqual(item.price, self.product.price)
        self.assertEqual(item.cost_price, self.product.cost_price)

    def test_order_creation_does_not_deduct_stock(self):
        data = {
            'customer': self.customer.id,
            'items': [
                {'product': self.product.id, 'quantity': 3}
            ]
        }

        response = self.client.post('/api/orders/', data, format='json')

        self.assertEqual(response.status_code, 201)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 20)

    def test_order_list(self):
        order = Order.objects.create(customer=self.customer)

        response = self.client.get('/api/orders/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data[0]['id'], order.id)

    def test_order_detail(self):
        order = Order.objects.create(customer=self.customer)

        response = self.client.get(f'/api/orders/{order.id}/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['id'], order.id)

    def test_order_update(self):
        order = Order.objects.create(customer=self.customer)

        response = self.client.patch(
            f'/api/orders/{order.id}/update/',
            {'customer': self.customer.id},
            format='json'
        )

        self.assertEqual(response.status_code, 200)

    def test_complete_order_deducts_stock(self):
        order = Order.objects.create(customer=self.customer)

        OrderItem.objects.create(
            order=order,
            product=self.product,
            quantity=3,
            price=self.product.price,
            cost_price=self.product.cost_price
        )

        response = self.client.post(
            f'/api/orders/complete/{order.id}/'
        )

        self.assertEqual(response.status_code, 200)

        self.product.refresh_from_db()
        order.refresh_from_db()

        self.assertEqual(self.product.stock_quantity, 17)
        self.assertEqual(order.status, 'completed')

        self.assertTrue(
            StockMovement.objects.filter(
                product=self.product,
                movement_type='OUT',
                quantity=3
            ).exists()
        )

    def test_complete_order_twice(self):
        order = Order.objects.create(
            customer=self.customer,
            status='completed'
        )

        response = self.client.post(
            f'/api/orders/complete/{order.id}/'
        )

        self.assertEqual(response.status_code, 400)

    def test_cancel_completed_order_restores_stock(self):
        order = Order.objects.create(
            customer=self.customer,
            status='completed'
        )

        self.product.stock_quantity = 17
        self.product.save()

        OrderItem.objects.create(
            order=order,
            product=self.product,
            quantity=3,
            price=self.product.price,
            cost_price=self.product.cost_price
        )

        response = self.client.post(
            f'/api/orders/cancel/{order.id}/'
        )

        self.assertEqual(response.status_code, 200)

        self.product.refresh_from_db()
        order.refresh_from_db()

        self.assertEqual(self.product.stock_quantity, 20)
        self.assertEqual(order.status, 'cancelled')

        self.assertTrue(
            StockMovement.objects.filter(
                product=self.product,
                movement_type='IN',
                quantity=3
            ).exists()
        )

    def test_cancel_pending_order_does_not_restore_stock(self):
        order = Order.objects.create(customer=self.customer)

        response = self.client.post(
            f'/api/orders/cancel/{order.id}/'
        )

        self.assertEqual(response.status_code, 200)

        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 20)

    def test_cancel_order_twice(self):
        order = Order.objects.create(
            customer=self.customer,
            status='cancelled'
        )

        response = self.client.post(
            f'/api/orders/cancel/{order.id}/'
        )

        self.assertEqual(response.status_code, 400)

    def test_complete_order_with_insufficient_stock(self):
        order = Order.objects.create(customer=self.customer)

        OrderItem.objects.create(
            order=order,
            product=self.product,
            quantity=25,
            price=self.product.price,
            cost_price=self.product.cost_price
        )

        response = self.client.post(
            f'/api/orders/complete/{order.id}/'
        )

        self.assertEqual(response.status_code, 400)

        self.product.refresh_from_db()
        order.refresh_from_db()

        self.assertEqual(self.product.stock_quantity, 20)
        self.assertEqual(order.status, 'pending')

    def test_cannot_complete_cancelled_order(self):
        order = Order.objects.create(
            customer=self.customer,
            status='cancelled'
        )

        response = self.client.post(
            f'/api/orders/complete/{order.id}/'
        )

        self.assertEqual(response.status_code, 400)

    def test_cannot_edit_completed_order(self):
        order = Order.objects.create(
            customer=self.customer,
            status='completed'
        )

        response = self.client.patch(
            f'/api/orders/{order.id}/update/',
            {'customer': self.customer.id},
            format='json'
        )

        self.assertEqual(response.status_code, 400)

    def test_normal_user_cannot_view_orders(self):
        user = User.objects.create_user(
            username='normal_order_user',
            password='test123'
        )

        self.client.force_authenticate(user=user)

        response = self.client.get('/api/orders/')

        self.assertEqual(response.status_code, 403)

    def test_normal_user_cannot_create_order(self):
        user = User.objects.create_user(
            username='normal_order_create',
            password='test123'
        )

        self.client.force_authenticate(user=user)

        data = {
            'customer': self.customer.id,
            'items': [
                {'product': self.product.id, 'quantity': 1}
            ]
        }

        response = self.client.post(
            '/api/orders/',
            data,
            format='json'
        )

        self.assertEqual(response.status_code, 403)

    def test_unauthenticated_user_cannot_view_orders(self):
        client = APIClient()

        response = client.get('/api/orders/')

        self.assertEqual(response.status_code, 401)