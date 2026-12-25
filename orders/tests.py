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


class OrderReceiptAPITestCase(TestCase):

    def setUp(self):
        self.staff = User.objects.create_user(
            username='receipt_staff',
            password='test123',
            first_name='Riya',
            last_name='Sharma',
            is_staff=True
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.staff)

        self.category = Category.objects.create(name='Receipt Electronics')
        self.product = Product.objects.create(
            name='Mechanical Keyboard',
            sku='RCP-KB-001',
            price=2500,
            cost_price=1500,
            stock_quantity=10,
            reorder_level=2,
            category=self.category
        )
        self.customer = Customer.objects.create(
            name='Karan Mehta',
            email='karan_receipt@example.com',
            phone='9811122233',
            address='42 MG Road, Pune'
        )

    def _create_completed_order(self):
        order = Order.objects.create(customer=self.customer, status='completed')
        OrderItem.objects.create(
            order=order,
            product=self.product,
            quantity=2,
            price=2500,
            cost_price=1500
        )
        return order

    def test_generate_receipt_for_completed_order_uses_stored_price(self):
        order = self._create_completed_order()
        # Mutate current product price after order creation to verify snapshot price integrity
        self.product.price = 3200
        self.product.save()

        response = self.client.post(f'/api/orders/{order.id}/receipt/')

        self.assertEqual(response.status_code, 201)
        data = response.data
        self.assertTrue(data['receipt_number'].startswith('RQ-'))
        self.assertEqual(data['order_id'], order.id)
        self.assertEqual(data['order_status'], 'completed')
        self.assertEqual(data['store']['name'], 'RetailQ')
        self.assertEqual(data['customer']['name'], 'Karan Mehta')
        self.assertEqual(data['customer']['phone'], '9811122233')
        self.assertEqual(data['customer']['address'], '42 MG Road, Pune')
        self.assertEqual(data['staff_member']['username'], 'receipt_staff')
        self.assertEqual(data['staff_member']['full_name'], 'Riya Sharma')
        self.assertEqual(len(data['items']), 1)
        self.assertEqual(data['items'][0]['unit_price'], '2500.00')
        self.assertEqual(data['items'][0]['line_total'], '5000.00')
        self.assertEqual(data['subtotal'], '5000.00')
        self.assertEqual(data['grand_total'], '5000.00')
        self.assertEqual(data['reprint_count'], 0)

        # Verify OrderSerializer exposes read-only receipt_number
        order_resp = self.client.get(f'/api/orders/{order.id}/')
        self.assertEqual(order_resp.status_code, 200)
        self.assertEqual(order_resp.data['receipt_number'], data['receipt_number'])

    def test_generate_receipt_prevents_duplicates(self):
        from orders.models import Receipt

        order = self._create_completed_order()
        first = self.client.post(f'/api/orders/{order.id}/receipt/')
        second = self.client.post(f'/api/orders/{order.id}/receipt/')

        self.assertEqual(first.status_code, 201)
        self.assertEqual(second.status_code, 200)
        self.assertEqual(first.data['receipt_number'], second.data['receipt_number'])
        self.assertEqual(Receipt.objects.filter(order=order).count(), 1)

    def test_cannot_generate_receipt_for_non_completed_orders(self):
        from orders.models import Receipt

        for status_val in ['pending', 'processing', 'cancelled']:
            order = Order.objects.create(customer=self.customer, status=status_val)
            OrderItem.objects.create(
                order=order,
                product=self.product,
                quantity=1,
                price=2500,
                cost_price=1500
            )
            response = self.client.post(f'/api/orders/{order.id}/receipt/')
            self.assertEqual(response.status_code, 400)
            order.refresh_from_db()
            self.product.refresh_from_db()
            self.assertEqual(order.status, status_val)
            self.assertEqual(self.product.stock_quantity, 10)
            self.assertFalse(Receipt.objects.filter(order=order).exists())

    def test_get_and_reprint_existing_receipt(self):
        order = self._create_completed_order()

        missing = self.client.get(f'/api/orders/{order.id}/receipt/')
        self.assertEqual(missing.status_code, 404)

        created = self.client.post(f'/api/orders/{order.id}/receipt/')
        self.assertEqual(created.status_code, 201)
        receipt_num = created.data['receipt_number']

        fetched = self.client.get(f'/api/orders/{order.id}/receipt/')
        self.assertEqual(fetched.status_code, 200)
        self.assertEqual(fetched.data['receipt_number'], receipt_num)
        self.assertEqual(fetched.data['reprint_count'], 0)

        reprint = self.client.post(f'/api/orders/{order.id}/receipt/reprint/')
        self.assertEqual(reprint.status_code, 200)
        self.assertEqual(reprint.data['receipt_number'], receipt_num)
        self.assertEqual(reprint.data['reprint_count'], 1)
        self.assertIsNotNone(reprint.data['last_printed_at'])

    def test_receipt_permissions_enforced(self):
        order = self._create_completed_order()
        self.client.post(f'/api/orders/{order.id}/receipt/')

        normal_user = User.objects.create_user(
            username='normal_receipt_user',
            password='test123',
            is_staff=False
        )
        self.client.force_authenticate(user=normal_user)

        self.assertEqual(self.client.get(f'/api/orders/{order.id}/receipt/').status_code, 403)
        self.assertEqual(self.client.post(f'/api/orders/{order.id}/receipt/').status_code, 403)
        self.assertEqual(self.client.post(f'/api/orders/{order.id}/receipt/reprint/').status_code, 403)

        anon = APIClient()
        self.assertEqual(anon.get(f'/api/orders/{order.id}/receipt/').status_code, 401)
        self.assertEqual(anon.post(f'/api/orders/{order.id}/receipt/').status_code, 401)
        self.assertEqual(anon.post(f'/api/orders/{order.id}/receipt/reprint/').status_code, 401)
