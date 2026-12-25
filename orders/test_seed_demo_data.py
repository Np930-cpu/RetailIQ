from decimal import Decimal
from io import StringIO

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.db.models import F, Sum
from django.test import TestCase
from rest_framework.test import APIClient

from customers.models import Customer
from inventory.models import StockMovement
from orders.models import Order, OrderItem, Receipt
from products.models import Category, Product


class SeedDemoDataCommandTestCase(TestCase):
    def test_seed_demo_data_preserves_existing_records_and_reconciles_stock(self):
        User = get_user_model()
        staff_user = User.objects.create_user(
            username='existing_staff',
            password='staffpass123',
            is_staff=True,
        )

        # Pre-existing real records that must remain untouched
        existing_cat = Category.objects.create(
            name='Legacy Category',
            description='Must not be overwritten',
        )
        existing_prod = Product.objects.create(
            name='Legacy Product',
            sku='LEGACY-001',
            price=Decimal('500.00'),
            cost_price=Decimal('300.00'),
            stock_quantity=12,
            reorder_level=5,
            category=existing_cat,
        )
        existing_cust = Customer.objects.create(
            name='Legacy Customer',
            email='legacy@example.com',
            phone='9998887776',
            address='Legacy Address',
        )
        existing_order = Order.objects.create(customer=existing_cust, status='pending')
        OrderItem.objects.create(
            order=existing_order,
            product=existing_prod,
            quantity=2,
            price=existing_prod.price,
            cost_price=existing_prod.cost_price,
        )

        out = StringIO()
        call_command('seed_demo_data', stdout=out)

        # Exact expected totals (existing + demo)
        self.assertEqual(Category.objects.count(), 1 + 10)
        self.assertEqual(Product.objects.count(), 1 + 100)
        self.assertEqual(Customer.objects.count(), 1 + 50)
        self.assertEqual(Order.objects.count(), 1 + 300)

        demo_orders = Order.objects.filter(customer__email__endswith='retailq-demo.example')
        self.assertEqual(demo_orders.filter(status='completed').count(), 220)
        self.assertEqual(demo_orders.filter(status='pending').count(), 40)
        self.assertEqual(demo_orders.filter(status='processing').count(), 25)
        self.assertEqual(demo_orders.filter(status='cancelled').count(), 15)

        # Receipts: 218 on completed demo orders, 2 completed demo orders left without receipts
        demo_receipts = Receipt.objects.filter(order__in=demo_orders)
        self.assertEqual(demo_receipts.count(), 218)
        self.assertEqual(
            demo_orders.filter(status='completed', receipt__isnull=True).count(),
            2,
        )
        self.assertEqual(
            demo_orders.exclude(status='completed').filter(receipt__isnull=False).count(),
            0,
        )
        self.assertTrue(all(r.issued_by_id == staff_user.id for r in demo_receipts))
        self.assertEqual(User.objects.filter(is_staff=True).count(), 1)

        # Low stock and out of stock products exist among demo catalog
        demo_products = Product.objects.filter(sku__startswith='RQ-DEMO-')
        self.assertGreater(demo_products.filter(stock_quantity=0).count(), 0)
        self.assertGreater(
            demo_products.filter(stock_quantity__gt=0, stock_quantity__lt=F('reorder_level')).count(),
            0,
        )

        # Ledger reconciliation check: Product.stock_quantity == SUM(IN) - SUM(OUT)
        for product in demo_products:
            in_sum = (
                StockMovement.objects.filter(product=product, movement_type='IN').aggregate(
                    s=Sum('quantity')
                )['s']
                or 0
            )
            out_sum = (
                StockMovement.objects.filter(product=product, movement_type='OUT').aggregate(
                    s=Sum('quantity')
                )['s']
                or 0
            )
            self.assertEqual(product.stock_quantity, in_sum - out_sum)

        # Existing records were not deleted or overwritten
        existing_cat.refresh_from_db()
        existing_prod.refresh_from_db()
        existing_cust.refresh_from_db()
        existing_order.refresh_from_db()
        self.assertEqual(existing_cat.description, 'Must not be overwritten')
        self.assertEqual(existing_prod.stock_quantity, 12)
        self.assertEqual(existing_order.status, 'pending')

        # Re-running command prevents duplicate demo records
        second_out = StringIO()
        call_command('seed_demo_data', stdout=second_out)
        self.assertEqual(Category.objects.count(), 11)
        self.assertEqual(Product.objects.count(), 101)
        self.assertEqual(Customer.objects.count(), 51)
        self.assertEqual(Order.objects.count(), 301)
        self.assertEqual(Receipt.objects.count(), 218)

        # Analytics endpoints return 12 months of sales and valid KPIs
        client = APIClient()
        client.force_authenticate(user=staff_user)
        monthly = client.get('/api/analytics/monthly-sales/')
        self.assertEqual(monthly.status_code, 200)
        self.assertEqual(len(monthly.json()), 12)
        revenue = client.get('/api/analytics/revenue/')
        profit = client.get('/api/analytics/profit/')
        self.assertEqual(revenue.status_code, 200)
        self.assertGreater(Decimal(str(revenue.json()['revenue'])), 0)
        self.assertGreater(Decimal(str(profit.json()['profit'])), 0)
        self.assertGreater(
            Decimal(str(revenue.json()['revenue'])),
            Decimal(str(profit.json()['profit'])),
        )

    def test_seed_demo_data_succeeds_without_existing_staff_user(self):
        call_command('seed_demo_data', stdout=StringIO())
        self.assertEqual(Receipt.objects.count(), 218)
        self.assertTrue(all(r.issued_by_id is None for r in Receipt.objects.all()))
        self.assertEqual(get_user_model().objects.filter(is_staff=True).count(), 0)
