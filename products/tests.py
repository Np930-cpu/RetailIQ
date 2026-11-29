from django.test import TestCase
from products.models import Product,Category
from django.contrib.auth.models import User
from rest_framework.test import APIClient

#test_product_creation
class ProductCreationTestCase(TestCase):
    def setUp(self):
        self.category=Category.objects.create(name='Electronics')
    def test_product_creation(self):
        product = Product.objects.create(name="Wireless Mouse",
            sku="TEST-001",
            price=799,
            cost_price=450,
            stock_quantity=20,
            reorder_level=5,
            category=self.category)
        self.assertTrue(Product.objects.filter(sku="TEST-001").exists())
        self.assertEqual(product.name, "Wireless Mouse")
        self.assertTrue(product.is_active)
        self.assertIsNotNone(product.created_at)

class InvalidProductTestCase(TestCase):
    def setUp(self):
        self.user=User.objects.create_user(
            username="test123",
            password="1234321",
            is_staff=True
          )
        self.client=APIClient()
        self.client.force_authenticate(user=self.user)
        self.category = Category.objects.create(name='Electronics')
        self.product=Product.objects.create(
            name="Wireless Mouse",
            sku="TEST-001",
            price=799,
            cost_price=450,
            stock_quantity=20,
            reorder_level=5,
            category=self.category
        )

    def test_product_price_zero(self):
        response=self.client.post('/api/products/',{
        'name': 'Test Product',
        'sku': 'TEST-INVALID',
        'price': 0,
        'cost_price': 100,
        'stock_quantity': 10,
        'reorder_level': 5,
        'category': self.category.id
        },
        format='json'
        )
        self.assertEqual(response.status_code, 400)
        self.assertFalse(Product.objects.filter(sku='TEST-INVALID').exists())

    def test_product_creation_api(self):
        response=self.client.post(
            '/api/products/',{
                'name': 'Gaming Mouse',
                'sku': 'TEST-002',
                'price': '1200',
                'cost_price':'700',
                'stock_quantity': '15',
                'reorder_level':'5',
                'category':self.category.id},format='json')
        self.assertEqual(response.status_code, 201)
        self.assertTrue(Product.objects.filter(sku='TEST-002').exists())
        self.assertEqual(response.data['name'], 'Gaming Mouse')
#Permission Test Case
    def test_normal_user_cannot_create_product(self):
        user=User.objects.create_user(
            username='Test2',
            password='1234321',
            is_staff=False
        )

        self.client=APIClient()
        self.client.force_authenticate(user=user)
        response=self.client.post(
                    '/api/products/',{
                        'name': 'Gaming Mouse',
                        'sku': 'TEST-002',
                        'price': '1200',
                        'cost_price':'700',
                        'stock_quantity': '15',
                        'reorder_level':'5',
                        'category':self.category.id},format='json')
        self.assertEqual(response.status_code, 403)
# we test normal user cannot updat product
    def test_normal_user_cannot_update_product(self):
        user=User.objects.create_user(
                    username='Test3',
                    password='1234321',
                    is_staff=False
                )
        self.client=APIClient()
        self.client.force_authenticate(user=user)
        response=self.client.patch(
            f'/api/products/{self.product.id}/update/',
            {'price':'1200'},format='json'
        )
        self.assertEqual(response.status_code, 403)
#Now we check that staff user can update product
    def test_staff_can_update_product(self):
        user=User.objects.create_user(
            username='Test4',
            password='12345',
            is_staff=True
        )
        self.client=APIClient()
        self.client.force_authenticate(user=user)
        response=self.client.patch(
            f'/api/products/{self.product.id}/update/',
            {'price':'1800'},format='json'
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['price'], '1800.00')
#normal user cannot delete product
    def test_normal_cannot_delete_product(self):
        user=User.objects.create_user(
            username='Test5',
            password='12345',
            is_staff=False
        )
        self.client=APIClient()
        self.client.force_authenticate(user=user)
        response=self.client.delete(f'/api/products/{self.product.id}/delete/')
        self.assertEqual(response.status_code, 403)
        self.assertTrue(
            Product.objects.filter(id=self.product.id).exists())
#staff can delete product
    def test_staff_can_delete_product(self):
        user=User.objects.create_user(
            username='Test6',
            password='12345',
            is_staff=True
        )
        self.client=APIClient()
        self.client.force_authenticate(user=user)
        response=self.client.delete(f'/api/products/{self.product.id}/delete/')
        self.assertEqual(response.status_code,204)
        self.assertFalse(Product.objects.filter(id=self.product.id).exists())
#normal user view product list
    def test_normal_user_can_view_product_list(self):
        user=User.objects.create_user(
            username='Test7',
            password='12345',
            is_staff=False  
        )
        self.client = APIClient()
        self.client.force_authenticate(user=user)
        response = self.client.get('/api/products/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data[0]['id'], self.product.id)
# unauthorize user cannot view product list
    def test_unauthenticated_user_cannot_view_product_list(self):
        self.client = APIClient()
        response=self.client.get('/api/products/')
        self.assertEqual(response.status_code,401)

    def test_normal_user_can_view_product_detail(self):
        user=User.objects.create_user(
            username='Test7',
            password='12345',
            is_staff=False
        )
        self.client=APIClient()
        self.client.force_authenticate(user=user)
        response=self.client.get(f'/api/products/{self.product.id}/')
        self.assertEqual(response.status_code,200)

    def test_unauthenticated_user_cannot_view_product_detail(self):
        self.client = APIClient()
        response=self.client.get(f'/api/products/{self.product.id}/')
        self.assertEqual(response.status_code,401)


