
from decimal import Decimal

from django.test import TestCase
from django.contrib.auth.models import User
from rest_framework.test import APIClient

from products.models import Product, Category
from customers.models import Customer
from orders.models import Order, OrderItem


class AnalyticsAPITestCase(TestCase):

    def setUp(self):
        self.staff = User.objects.create_user(
            username='analytics_staff',
            password='test123',
            is_staff=True
        )

        self.client = APIClient()
        self.client.force_authenticate(user=self.staff)

        self.category = Category.objects.create(
            name='Analytics Electronics'
        )

        self.product = Product.objects.create(
            name='Analytics Mouse',
            sku='ANALYTICS-001',
            price=799,
            cost_price=450,
            stock_quantity=3,
            reorder_level=5,
            category=self.category
        )

        self.out_product = Product.objects.create(
            name='Analytics Keyboard',
            sku='ANALYTICS-002',
            price=1500,
            cost_price=1000,
            stock_quantity=0,
            reorder_level=2,
            category=self.category
        )

        self.customer = Customer.objects.create(
            name='Analytics Customer',
            email='analytics@example.com',
            phone='9876543210',
            address='Delhi'
        )

        self.completed_order = Order.objects.create(
            customer=self.customer,
            status='completed'
        )

        OrderItem.objects.create(
            order=self.completed_order,
            product=self.product,
            quantity=2,
            price=799,
            cost_price=450
        )

        self.pending_order = Order.objects.create(
            customer=self.customer,
            status='pending'
        )

        OrderItem.objects.create(
            order=self.pending_order,
            product=self.product,
            quantity=5,
            price=799,
            cost_price=450
        )

    # REVENUE TESTS

    def test_revenue_api(self):
        response = self.client.get('/api/analytics/revenue/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            Decimal(str(response.data['revenue'])),
            Decimal('1598')
        )

    # PROFIT TESTS

    def test_profit_api(self):
        response = self.client.get('/api/analytics/profit/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            Decimal(str(response.data['profit'])),
            Decimal('698')
        )

    # TOP SELLING PRODUCT TEST

    def test_top_selling_products_api(self):
        response = self.client.get('/api/analytics/top-sold/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data[0]['product__name'],
            'Analytics Mouse'
        )
        self.assertEqual(response.data[0]['total_sold'], 2)

    # MONTHLY SALES TEST

    def test_monthly_sales_api(self):
        response = self.client.get('/api/analytics/monthly-sales/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(
            Decimal(str(response.data[0]['monthly_sales'])),
            Decimal('1598')
        )

    # CATEGORY SALES TEST

    def test_category_sales_api(self):
        response = self.client.get('/api/analytics/category-sales/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data[0]['product__category__name'],
            'Analytics Electronics'
        )
        self.assertEqual(
            Decimal(str(response.data[0]['category_sales'])),
            Decimal('1598')
        )

    # LOW STOCK TEST

    def test_low_stock_api(self):
        response = self.client.get('/api/analytics/low-stock/')

        self.assertEqual(response.status_code, 200)

        product_names = [item['name'] for item in response.data]

        self.assertIn('Analytics Mouse', product_names)
        self.assertIn('Analytics Keyboard', product_names)

    # SALES ANALYSIS TEST

    def test_sales_analysis_api(self):
        response = self.client.get('/api/analytics/sales-analysis/')

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            float(response.data['total_revenue']), 1598
        )
        self.assertEqual(
            float(response.data['total_cost']), 900
        )
        self.assertEqual(
            float(response.data['total_profit']), 698
        )

        self.assertEqual(
            response.data['product_sales'][0]['product__name'],
            'Analytics Mouse'
        )

    # AVERAGE ORDER VALUE TEST

    def test_average_order_value_api(self):
        response = self.client.get('/api/analytics/average-order/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['total_orders'], 1)

        self.assertEqual(
            Decimal(str(response.data['average_order_value'])),
            Decimal('1598')
        )

    # NUMPY COMPLETED SALES TEST

    def test_completed_sales_api(self):
        response = self.client.get('/api/analytics/completed-sales/')

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            float(response.data['average_sales']), 1598
        )
        self.assertEqual(
            float(response.data['maximum_sales']), 1598
        )
        self.assertEqual(
            float(response.data['minimum_sales']), 1598
        )
        self.assertEqual(
            float(response.data['sales_std']), 0
        )

    # INVENTORY SUMMARY TEST

    def test_inventory_summary_api(self):
        response = self.client.get('/api/analytics/inventory-value/')

        self.assertEqual(response.status_code, 200)

        self.assertEqual(
            float(response.data['total_inventory_value']), 1350
        )
        self.assertEqual(response.data['total_products'], 2)
        self.assertEqual(response.data['low_stock'], 2)

    # OUT OF STOCK TEST

    def test_out_of_stock_api(self):
        response = self.client.get('/api/analytics/out_stock/')

        self.assertEqual(response.status_code, 200)

        product_names = [item['name'] for item in response.data]

        self.assertIn('Analytics Keyboard', product_names)
        self.assertNotIn('Analytics Mouse', product_names)

    # EMPTY DATA TESTS

    def test_sales_analysis_without_completed_orders(self):
        self.completed_order.status = 'pending'
        self.completed_order.save()

        response = self.client.get('/api/analytics/sales-analysis/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data['message'],
            'No completed order found'
        )

    def test_average_order_without_completed_orders(self):
        self.completed_order.status = 'pending'
        self.completed_order.save()

        response = self.client.get('/api/analytics/average-order/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data['message'],
            'No completed order'
        )

    def test_completed_sales_without_completed_orders(self):
        self.completed_order.status = 'pending'
        self.completed_order.save()

        response = self.client.get('/api/analytics/completed-sales/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.data['message'],
            'No completed sales found'
        )

    # PERMISSION TESTS

    def test_normal_user_cannot_access_analytics(self):
        user = User.objects.create_user(
            username='normal_analytics_user',
            password='test123'
        )

        self.client.force_authenticate(user=user)

        endpoints = [
            'revenue/',
            'profit/',
            'top-sold/',
            'monthly-sales/',
            'category-sales/',
            'low-stock/',
            'out_stock/',
            'sales-analysis/',
            'average-order/',
            'completed-sales/',
            'inventory-value/'
        ]

        for endpoint in endpoints:
            with self.subTest(endpoint=endpoint):
                response = self.client.get(
                    f'/api/analytics/{endpoint}'
                )
                self.assertEqual(response.status_code, 403)

    def test_unauthenticated_user_cannot_access_analytics(self):
        client = APIClient()

        endpoints = [
            'revenue/',
            'profit/',
            'top-sold/',
            'monthly-sales/',
            'category-sales/',
            'low-stock/',
            'out_stock/',
            'sales-analysis/',
            'average-order/',
            'completed-sales/',
            'inventory-value/'
        ]

        for endpoint in endpoints:
            with self.subTest(endpoint=endpoint):
                response = client.get(
                    f'/api/analytics/{endpoint}'
                )
                self.assertEqual(response.status_code, 401)
