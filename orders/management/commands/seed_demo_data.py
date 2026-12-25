from datetime import datetime, timedelta
from decimal import Decimal
import random

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.db.models import Sum
from django.utils import timezone

from customers.models import Customer
from inventory.models import StockMovement
from orders.models import Order, OrderItem, Receipt
from products.models import Category, Product


DEMO_SKU_PREFIX = 'RQ-DEMO-'
DEMO_EMAIL_DOMAIN = 'retailq-demo.example'

# 10 distinct retail categories chosen to avoid colliding with pre-existing names
CATEGORY_SPECS = [
    ('Audio & Headphones', 'Wireless earbuds, headphones, Bluetooth speakers, and audio gear.', True),
    ('Computers & Peripherals', 'Keyboards, mice, webcams, hubs, laptop stands, and monitors.', True),
    ('Smart Home & IoT', 'Smart plugs, Wi-Fi bulbs, security cameras, and home automation.', True),
    ('Mobile Accessories', 'Fast chargers, power banks, braided cables, and protective mounts.', True),
    ('Home & Kitchen', 'Compact kitchen appliances, cookware, storage, and beverage gear.', True),
    ('Office & Stationery', 'Desk organizers, ergonomic accessories, notebooks, and planners.', True),
    ('Furniture & Lighting', 'LED desk lamps, monitor risers, task lighting, and shelving.', True),
    ('Personal Care & Wellness', 'Grooming tools, air purifiers, humidifiers, and wellness devices.', True),
    ('Fitness & Outdoors', 'Yoga mats, resistance bands, insulated flasks, and activity gear.', True),
    ('Seasonal & Giftware', 'Curated seasonal gift sets and limited-edition bundles.', False),
]

# 10 distinct product templates per category -> 10 x 10 = 100 unique demo products
PRODUCT_TEMPLATES_BY_CATEGORY = [
    [
        ('Studio ANC Wireless Headphones', '1699.00', '2999.00'),
        ('Pulse Buds Pro TWS Earbuds', '950.00', '1799.00'),
        ('BoomBox Portable Bluetooth Speaker', '1250.00', '2299.00'),
        ('ClearMic USB Condenser Microphone', '1450.00', '2499.00'),
        ('SoundBar Compact TV Speaker', '2600.00', '4499.00'),
        ('Acoustic Wired Studio Monitor', '1850.00', '3199.00'),
        ('Clip-On Lavalier Podcast Mic', '480.00', '899.00'),
        ('Pocket FM & BT Mini Speaker', '620.00', '1149.00'),
        ('Neckband Sport Wireless Audio', '590.00', '1099.00'),
        ('Dual-Driver Bass Earphones', '310.00', '599.00'),
    ],
    [
        ('Tactile 75% Mechanical Keyboard', '1950.00', '3499.00'),
        ('Silent Ergo Wireless Trackball', '1350.00', '2399.00'),
        ('USB-C 8-in-1 Gigabit Hub', '1180.00', '2199.00'),
        ('Full HD 1080p Autofocus Webcam', '1400.00', '2499.00'),
        ('Aluminum Foldable Laptop Stand', '680.00', '1299.00'),
        ('Extended Micro-Weave Desk Mat', '290.00', '549.00'),
        ('NVMe M.2 USB-C SSD Enclosure', '890.00', '1599.00'),
        ('Dual-Display HDMI Switch Box', '540.00', '999.00'),
        ('Numeric Keypad Wireless Pro', '520.00', '949.00'),
        ('Anti-Static Screen Cleaning Kit', '140.00', '299.00'),
    ],
    [
        ('Wi-Fi 16A Smart Energy Plug', '420.00', '799.00'),
        ('RGBW 9W Smart LED Bulb Pack', '580.00', '1099.00'),
        ('Indoor 2K Pan-Tilt Wi-Fi Camera', '1550.00', '2799.00'),
        ('Zigbee Door & Window Sensor', '490.00', '899.00'),
        ('Smart IR Universal Remote Hub', '670.00', '1249.00'),
        ('Motion-Sensing Night Hall Light', '260.00', '499.00'),
        ('Wi-Fi Video Doorbell Chime Kit', '2450.00', '4299.00'),
        ('Smart Temperature Humidity Node', '560.00', '1049.00'),
        ('Smart 4-Socket Surge Strip', '1120.00', '1999.00'),
        ('Voice-Ready Smart Bedside Clock', '1320.00', '2299.00'),
    ],
    [
        ('65W GaN Dual USB-C Charger', '1080.00', '1999.00'),
        ('20000mAh PD Fast Power Bank', '1290.00', '2299.00'),
        ('Braided 100W USB-C Cable 2m', '210.00', '449.00'),
        ('MagSafe Desk Charging Stand', '1150.00', '2099.00'),
        ('Vent-Mount Magnetic Car Holder', '340.00', '699.00'),
        ('Dual-Port 36W Car Fast Adapter', '380.00', '749.00'),
        ('Tempered Glass Privacy Guard', '160.00', '349.00'),
        ('Foldable Alloy Tablet Stand', '440.00', '849.00'),
        ('Waterproof Pouch Phone Sleeve', '180.00', '399.00'),
        ('USB-C to 3.5mm DAC Dongle', '240.00', '499.00'),
    ],
    [
        ('1.5L Double-Wall Electric Kettle', '890.00', '1599.00'),
        ('Digital Precision Kitchen Scale', '410.00', '799.00'),
        ('French Press Borosilicate 600ml', '560.00', '1049.00'),
        ('USB Rechargeable Milk Frother', '280.00', '549.00'),
        ('Borosilicate Airtight Jar Set', '690.00', '1299.00'),
        ('400W Mini Bullet Blender', '1350.00', '2399.00'),
        ('Automatic Espresso Grinder', '1620.00', '2899.00'),
        ('Silicone Baking Mat Duo', '250.00', '499.00'),
        ('Bamboo Magnetic Knife Strip', '470.00', '899.00'),
        ('Stainless Spice Carousel Rack', '740.00', '1399.00'),
    ],
    [
        ('Mesh Modular Pen Organizer', '260.00', '499.00'),
        ('Hardcover Dotted A5 Journal', '190.00', '399.00'),
        ('Ergonomic Gel Wrist Rest Set', '320.00', '599.00'),
        ('Magnetic Glass Whiteboard 45cm', '820.00', '1499.00'),
        ('Cable Management Under-Desk Tray', '490.00', '899.00'),
        ('Vertical Aluminum File Sorter', '610.00', '1149.00'),
        ('Refillable Fine Roller Pen Box', '240.00', '479.00'),
        ('Heavy-Duty Desktop Tape Dispenser', '210.00', '429.00'),
        ('Acoustic Desk Privacy Divider', '1150.00', '2099.00'),
        ('Sticky Index Tab & Memo Cube', '130.00', '279.00'),
    ],
    [
        ('Architectural Clamp LED Desk Lamp', '1180.00', '2149.00'),
        ('Walnut Veneer Monitor Riser', '980.00', '1799.00'),
        ('USB-C Screen-Bar Reading Light', '1040.00', '1899.00'),
        ('Under-Cabinet Motion LED Strip', '430.00', '799.00'),
        ('Minimalist Metal Bookend Pair', '290.00', '549.00'),
        ('3-Tier Corner Utility Shelf', '1390.00', '2499.00'),
        ('Warm Ambient Linen Table Lamp', '860.00', '1599.00'),
        ('Under-Desk Ergonomic Footrest', '780.00', '1449.00'),
        ('Rolling Printer Stand Cart', '1750.00', '3199.00'),
        ('Magnetic Key & Mail Wall Rack', '390.00', '749.00'),
    ],
    [
        ('HEPA H13 Desktop Air Purifier', '2450.00', '4299.00'),
        ('Ultrasonic Cool-Mist Humidifier', '920.00', '1699.00'),
        ('Rechargeable Beard & Hair Trimmer', '790.00', '1499.00'),
        ('Sonic Waterproof Electric Toothbrush', '840.00', '1549.00'),
        ('Deep-Tissue Mini Massage Gun', '1420.00', '2599.00'),
        ('Smart Body Composition Scale', '960.00', '1799.00'),
        ('Aromatherapy Ceramic Diffuser', '610.00', '1149.00'),
        ('Touch Dimmer Vanity LED Mirror', '720.00', '1349.00'),
        ('Hot & Cold Gel Compress Wrap', '270.00', '529.00'),
        ('Travel Digital Thermometer Pen', '180.00', '369.00'),
    ],
    [
        ('6mm TPE Non-Slip Yoga Mat', '640.00', '1199.00'),
        ('5-Level Fabric Resistance Bands', '420.00', '799.00'),
        ('1L Insulated Vacuum Flask', '460.00', '899.00'),
        ('Weighted Bearing Jump Rope', '310.00', '599.00'),
        ('Adjustable Hand Gripper Pro', '230.00', '449.00'),
        ('High-Density Foam Muscle Roller', '490.00', '949.00'),
        ('25L Ripstop Daypack Backpack', '1190.00', '2199.00'),
        ('Quick-Dry Microfiber Gym Towel', '220.00', '429.00'),
        ('USB Rechargeable Bike Tail Lamp', '360.00', '699.00'),
        ('Sweatproof Running Armband Pouch', '250.00', '499.00'),
    ],
    [
        ('Executive Desk Gift Box Set', '890.00', '1699.00'),
        ('Artisan Coffee Lover Gift Kit', '1050.00', '1949.00'),
        ('Winter Cozy Blanket & Mug Bundle', '940.00', '1749.00'),
        ('Festive Scented Soy Candle Trio', '580.00', '1099.00'),
        ('Traveler Tech Organizer Gift Pack', '760.00', '1399.00'),
        ('Desk Succulent Ceramic Planter', '320.00', '599.00'),
        ('Monogram Brass Bookmark Duo', '210.00', '429.00'),
        ('Holiday Fairy String Lights 10m', '280.00', '549.00'),
        ('Premium Wrapping & Ribbon Kit', '190.00', '379.00'),
        ('Commemorative Store Tote Bag', '230.00', '449.00'),
    ],
]

FIRST_NAMES = [
    'Aarav', 'Ananya', 'Vivaan', 'Diya', 'Aditya', 'Isha', 'Rohan', 'Kavya', 'Arjun', 'Meera',
    'Karan', 'Priya', 'Siddharth', 'Neha', 'Vikram', 'Sneha', 'Manish', 'Pooja', 'Dev', 'Riya',
    'Nikhil', 'Tanvi', 'Harsh', 'Shruti', 'Pranav', 'Nandini', 'Kunal', 'Swati', 'Varun', 'Aarti',
    'Gaurav', 'Bhavna', 'Tushar', 'Sakshi', 'Yash', 'Mansi', 'Deepak', 'Aditi', 'Rajesh', 'Simran',
    'Abhishek', 'kriti', 'Saurabh', 'Pallavi', 'Tarun', 'Divya', 'Akash', 'Roshni', 'Ankur', 'Shreya',
]

LAST_NAMES = [
    'Sharma', 'Patel', 'Verma', 'Nair', 'Iyer', 'Kulkarni', 'Mehta', 'Reddy', 'Joshi', 'Kapoor',
    'Gupta', 'Malhotra', 'Desai', 'Bansal', 'Chopra', 'Menon', 'Sinha', 'Rao', 'Tiwari', 'Bhat',
    'Agarwal', 'Bose', 'Saxena', 'Pillai', 'Jain',
]

CITIES = [
    ('Mumbai, MH 400001', 'MG Road'),
    ('Bengaluru, KA 560001', 'Indiranagar 100ft Rd'),
    ('Pune, MH 411001', 'FC Road'),
    ('New Delhi, DL 110001', 'Connaught Place'),
    ('Hyderabad, TS 500001', 'Banjara Hills'),
    ('Chennai, TN 600001', 'Anna Nagar'),
    ('Ahmedabad, GJ 380001', 'CG Road'),
    ('Kolkata, WB 700001', 'Park Street'),
]

# Completed orders spread across the last 12 months (oldest -> newest): sum = 220
COMPLETED_PER_MONTH = [14, 15, 16, 17, 18, 18, 19, 19, 20, 21, 21, 22]


def _month_bounds(now, months_ago):
    """Return (start_dt, end_dt) inside the target month strictly <= now."""
    total_months = now.year * 12 + (now.month - 1) - months_ago
    year, month_zero = divmod(total_months, 12)
    month = month_zero + 1

    if month == 12:
        next_month_start = timezone.make_aware(datetime(year + 1, 1, 1), timezone.get_current_timezone())
    else:
        next_month_start = timezone.make_aware(datetime(year, month + 1, 1), timezone.get_current_timezone())

    month_start = timezone.make_aware(datetime(year, month, 1), timezone.get_current_timezone())
    last_day = (next_month_start - timedelta(days=1)).day

    start_cap = month_start + timedelta(hours=9)
    if year == now.year and month == now.month:
        end_cap = max(start_cap, now - timedelta(hours=1))
    else:
        end_cap = timezone.make_aware(
            datetime(year, month, min(28, last_day), 20, 0),
            timezone.get_current_timezone(),
        )
    return start_cap, end_cap


def _random_dt_in_range(rng, start_dt, end_dt):
    span_seconds = max(60, int((end_dt - start_dt).total_seconds()))
    return start_dt + timedelta(seconds=rng.randint(0, span_seconds))


class Command(BaseCommand):
    help = (
        'Safely seed synthetic RetailQ demo data (10 categories, 100 products, 50 customers, '
        '300 orders over 12 months, stock movements, and 218 receipts) without modifying existing records.'
    )

    def handle(self, *args, **options):
        rng = random.Random(20261225)
        now = timezone.now()

        demo_skus = [f'{DEMO_SKU_PREFIX}{i:03d}' for i in range(1, 101)]
        demo_emails = [f'demo.customer{i:02d}@{DEMO_EMAIL_DOMAIN}' for i in range(1, 51)]

        with transaction.atomic():
            if self._demo_already_exists(demo_skus, demo_emails):
                self.stdout.write(
                    self.style.WARNING(
                        'Demo dataset already exists in the database. Skipping to preserve existing records and avoid duplicates.'
                    )
                )
                return

            categories = self._create_categories()
            products, product_plans = self._create_products_with_zero_stock(categories, rng)
            customers = self._create_customers(demo_emails)
            staff_user = self._find_existing_staff_user()

            (
                completed_specs,
                pending_specs,
                processing_specs,
                cancelled_specs,
                sold_counts,
                open_counts,
                post_cancel_out_counts,
            ) = self._plan_orders(products, customers, product_plans, rng, now)

            self._seed_opening_stock(
                products,
                product_plans,
                sold_counts,
                open_counts,
                completed_specs,
                post_cancel_out_counts,
                now,
            )

            created_completed_orders = self._persist_completed_orders(completed_specs)
            self._persist_open_orders(pending_specs, status='pending')
            self._persist_open_orders(processing_specs, status='processing')
            self._persist_cancelled_orders(cancelled_specs)

            receipt_count = self._generate_receipts(
                created_completed_orders,
                staff_user=staff_user,
                rng=rng,
                now=now,
            )

            # Verify exact stock reconciliation before committing transaction
            self._verify_stock_reconciliation(products)

        self.stdout.write(
            self.style.SUCCESS(
                f'Seeded RetailQ demo data cleanly: 10 categories, {len(products)} products, '
                f'{len(customers)} customers, 300 orders (220 completed, 40 pending, '
                f'25 processing, 15 cancelled), and {receipt_count} receipts '
                f'(2 completed orders left without receipts). Stock reconciliation passed.'
            )
        )

    def _demo_already_exists(self, demo_skus, demo_emails):
        return (
            Product.objects.filter(sku__in=demo_skus).exists()
            or Customer.objects.filter(email__in=demo_emails).exists()
            or Order.objects.filter(customer__email__in=demo_emails).exists()
        )

    def _create_categories(self):
        categories = []
        for name, description, is_active in CATEGORY_SPECS:
            # Never overwrite an existing category if a name already existed
            category, _ = Category.objects.get_or_create(
                name=name,
                defaults={'description': description, 'is_active': is_active},
            )
            categories.append(category)
        return categories

    def _create_products_with_zero_stock(self, categories, rng):
        products = []
        product_plans = {}
        idx = 1

        # Pick 8 out-of-stock indices and 14 low-stock indices across active products (idx 1..90)
        out_of_stock_indices = {9, 18, 29, 40, 50, 68, 79, 88}
        low_stock_indices = {4, 14, 23, 27, 34, 38, 44, 48, 54, 58, 64, 73, 77, 84}

        for cat_idx, category in enumerate(categories):
            templates = PRODUCT_TEMPLATES_BY_CATEGORY[cat_idx]
            for name, cost_str, price_str in templates:
                sku = f'{DEMO_SKU_PREFIX}{idx:03d}'
                reorder_level = rng.randint(8, 20)
                is_active = True
                if cat_idx == 9 and idx in {96, 97, 98, 99, 100}:
                    is_active = False

                if idx in out_of_stock_indices:
                    stock_tier = 'out'
                    target_ending = 0
                elif idx in low_stock_indices:
                    stock_tier = 'low'
                    target_ending = rng.randint(1, reorder_level - 1)
                else:
                    stock_tier = 'healthy'
                    target_ending = reorder_level + rng.randint(18, 95)

                product = Product.objects.create(
                    name=name,
                    sku=sku,
                    description=f'{name} for retail inventory catalog ({category.name}).',
                    price=Decimal(price_str),
                    cost_price=Decimal(cost_str),
                    stock_quantity=0,
                    reorder_level=reorder_level,
                    is_active=is_active,
                    category=category,
                )
                products.append(product)
                product_plans[product.id] = {
                    'tier': stock_tier,
                    'target_ending': target_ending,
                    'is_active': is_active,
                }
                idx += 1

        return products, product_plans

    def _create_customers(self, demo_emails):
        customers = []
        for idx, email in enumerate(demo_emails):
            first = FIRST_NAMES[idx % len(FIRST_NAMES)].capitalize()
            last = LAST_NAMES[(idx * 3 + 5) % len(LAST_NAMES)]
            city, street = CITIES[idx % len(CITIES)]
            phone = f'98{10000000 + (idx + 1) * 19381}'[:10]
            customer = Customer.objects.create(
                name=f'{first} {last}',
                email=email,
                phone=phone,
                address=f'{12 + idx * 3}, {street}, {city}',
                is_active=(idx < 47),
            )
            customers.append(customer)
        return customers

    def _find_existing_staff_user(self):
        User = get_user_model()
        return (
            User.objects.filter(is_staff=True, is_active=True).order_by('id').first()
            or User.objects.filter(is_staff=True).order_by('id').first()
        )

    def _plan_orders(self, products, customers, product_plans, rng, now):
        healthy_active = [
            p for p in products if product_plans[p.id]['tier'] == 'healthy' and p.is_active
        ]
        all_active = [p for p in products if p.is_active]
        out_and_low = [
            p for p in products if product_plans[p.id]['tier'] in {'out', 'low'}
        ]
        active_customers = [c for c in customers if c.is_active]

        sold_counts = {p.id: 0 for p in products}
        open_counts = {p.id: 0 for p in products}
        post_cancel_out_counts = {p.id: 0 for p in products}

        # 1) Plan 220 completed orders across the last 12 calendar months
        completed_specs = []
        # Reserve an early pool of completed orders touching out/low-stock products so
        # every out-of-stock/low-stock product has genuine sales history and opening_qty > 0.
        for months_ago_idx, count in enumerate(COMPLETED_PER_MONTH):
            months_ago = 11 - months_ago_idx
            start_dt, end_dt = _month_bounds(now, months_ago)
            for _ in range(count):
                order_dt = _random_dt_in_range(rng, start_dt, end_dt)
                completed_specs.append({
                    'order_dt': order_dt,
                    'customer': rng.choice(customers if months_ago > 3 else active_customers),
                    'items': [],
                })

        completed_specs.sort(key=lambda spec: spec['order_dt'])

        # Guarantee every demo product appears in at least 1 completed order so revenue & stock movements are rich
        for idx, product in enumerate(products):
            spec = completed_specs[(idx * 2) % len(completed_specs)]
            qty = rng.randint(2, 5) if product in out_and_low else rng.randint(1, 4)
            spec['items'].append((product, qty))
            sold_counts[product.id] += qty

        # Fill each completed order up to 1..4 distinct items
        for spec in completed_specs:
            existing_ids = {p.id for p, _ in spec['items']}
            desired_lines = rng.randint(1, 4)
            pool = healthy_active if len(existing_ids) > 0 else all_active
            candidates = [p for p in pool if p.id not in existing_ids]
            rng.shuffle(candidates)
            for product in candidates[: max(0, desired_lines - len(spec['items']))]:
                qty = rng.randint(1, 5)
                spec['items'].append((product, qty))
                sold_counts[product.id] += qty

        # 2) Plan 40 pending + 25 processing orders using strictly healthy active products
        #    so every pending/processing order has sufficient stock to be completed live in UI.
        recent_start, recent_end = _month_bounds(now, 0)
        prev_start, _ = _month_bounds(now, 1)

        def build_open_specs(total_count):
            specs = []
            for _ in range(total_count):
                order_dt = _random_dt_in_range(rng, prev_start, recent_end)
                chosen = rng.sample(healthy_active, rng.randint(1, 3))
                items = []
                for p in chosen:
                    qty = rng.randint(1, 3)
                    items.append((p, qty))
                    open_counts[p.id] += qty
                specs.append({
                    'order_dt': order_dt,
                    'customer': rng.choice(active_customers),
                    'items': items,
                })
            return specs

        pending_specs = build_open_specs(40)
        processing_specs = build_open_specs(25)

        # 3) Plan 15 cancelled orders: 10 pre-completion cancellations (no stock movement),
        #    5 post-completion cancellations (OUT deducted then IN restored -> net 0 stock).
        cancelled_specs = []
        three_mo_start, _ = _month_bounds(now, 2)
        for c_idx in range(15):
            order_dt = _random_dt_in_range(rng, three_mo_start, recent_end)
            chosen = rng.sample(healthy_active, rng.randint(1, 3))
            items = [(p, rng.randint(1, 3)) for p in chosen]
            was_completed_first = c_idx < 5
            if was_completed_first:
                for p, qty in items:
                    post_cancel_out_counts[p.id] += qty
            cancelled_specs.append({
                'order_dt': order_dt,
                'customer': rng.choice(active_customers),
                'items': items,
                'was_completed_first': was_completed_first,
            })

        return (
            completed_specs,
            pending_specs,
            processing_specs,
            cancelled_specs,
            sold_counts,
            open_counts,
            post_cancel_out_counts,
        )

    def _seed_opening_stock(
        self,
        products,
        product_plans,
        sold_counts,
        open_counts,
        completed_specs,
        post_cancel_out_counts,
        now,
    ):
        opening_start, _ = _month_bounds(now, 11)
        opening_dt = opening_start - timedelta(hours=2)
        restock_start, restock_end = _month_bounds(now, 6)
        restock_dt = restock_start + (restock_end - restock_start) // 2

        early_sold_counts = {p.id: 0 for p in products}
        for spec in completed_specs:
            if spec['order_dt'] <= restock_dt:
                for product, qty in spec['items']:
                    early_sold_counts[product.id] += qty

        for product in products:
            plan = product_plans[product.id]
            target_ending = max(
                plan['target_ending'],
                open_counts[product.id] + 5 if plan['tier'] == 'healthy' else plan['target_ending'],
            )
            total_in_needed = max(1, sold_counts[product.id] + target_ending)

            # Split high-volume healthy items into opening stock + mid-year supplier restock
            # while guaranteeing opening_qty always covers all completed sales prior to restock_dt.
            min_opening = max(10, early_sold_counts[product.id] + 5)
            preferred_opening = max(min_opening, (total_in_needed * 2) // 3)
            if total_in_needed >= 40 and preferred_opening < total_in_needed and post_cancel_out_counts[product.id] == 0:
                opening_qty = preferred_opening
                restock_qty = total_in_needed - opening_qty
            else:
                opening_qty = total_in_needed
                restock_qty = 0

            product.stock_quantity += opening_qty
            mv_open = StockMovement.objects.create(
                product=product,
                movement_type='IN',
                quantity=opening_qty,
                notes='Initial opening stock',
            )
            StockMovement.objects.filter(pk=mv_open.pk).update(created_at=opening_dt)

            if restock_qty > 0:
                product.stock_quantity += restock_qty
                mv_restock = StockMovement.objects.create(
                    product=product,
                    movement_type='IN',
                    quantity=restock_qty,
                    notes='Supplier stock replenishment',
                )
                StockMovement.objects.filter(pk=mv_restock.pk).update(created_at=restock_dt)

            product.save(update_fields=['stock_quantity', 'updated_at'])

    def _persist_completed_orders(self, completed_specs):
        created_orders = []
        for spec in completed_specs:
            order_dt = spec['order_dt']
            order = Order.objects.create(customer=spec['customer'], status='pending')

            per_product = {}
            for product, qty in spec['items']:
                OrderItem.objects.create(
                    order=order,
                    product=product,
                    quantity=qty,
                    price=product.price,
                    cost_price=product.cost_price,
                )
                per_product[product.id] = per_product.get(product.id, 0) + qty

            # Mirror orders.views.complete_order stock deduction + StockMovement OUT
            for product_id in sorted(per_product):
                qty = per_product[product_id]
                product = Product.objects.select_for_update().get(id=product_id)
                if product.stock_quantity < qty:
                    raise CommandError(
                        f'Insufficient stock while completing demo order for {product.sku}: '
                        f'have {product.stock_quantity}, need {qty}'
                    )
                product.stock_quantity -= qty
                product.save(update_fields=['stock_quantity', 'updated_at'])
                mv = StockMovement.objects.create(
                    product=product,
                    movement_type='OUT',
                    quantity=qty,
                    notes='Stock deducted for completed order',
                )
                StockMovement.objects.filter(pk=mv.pk).update(created_at=order_dt)

            Order.objects.filter(pk=order.pk).update(
                status='completed',
                order_date=order_dt,
                created_at=order_dt,
                updated_at=order_dt,
            )
            order.refresh_from_db()
            created_orders.append(order)

        return created_orders

    def _persist_open_orders(self, specs, status):
        for spec in specs:
            order_dt = spec['order_dt']
            order = Order.objects.create(customer=spec['customer'], status=status)
            for product, qty in spec['items']:
                product.refresh_from_db()
                if product.stock_quantity < qty:
                    raise CommandError(
                        f'Insufficient stock for open demo order item {product.sku}'
                    )
                OrderItem.objects.create(
                    order=order,
                    product=product,
                    quantity=qty,
                    price=product.price,
                    cost_price=product.cost_price,
                )
            Order.objects.filter(pk=order.pk).update(
                order_date=order_dt,
                created_at=order_dt,
                updated_at=order_dt,
            )

    def _persist_cancelled_orders(self, cancelled_specs):
        for spec in cancelled_specs:
            order_dt = spec['order_dt']
            order = Order.objects.create(customer=spec['customer'], status='pending')
            per_product = {}
            for product, qty in spec['items']:
                OrderItem.objects.create(
                    order=order,
                    product=product,
                    quantity=qty,
                    price=product.price,
                    cost_price=product.cost_price,
                )
                per_product[product.id] = per_product.get(product.id, 0) + qty

            if spec['was_completed_first']:
                for product_id in sorted(per_product):
                    qty = per_product[product_id]
                    product = Product.objects.select_for_update().get(id=product_id)
                    if product.stock_quantity < qty:
                        raise CommandError(
                            f'Insufficient stock for post-completion cancel simulation on {product.sku}'
                        )
                    product.stock_quantity -= qty
                    product.save(update_fields=['stock_quantity', 'updated_at'])
                    mv_out = StockMovement.objects.create(
                        product=product,
                        movement_type='OUT',
                        quantity=qty,
                        notes='Stock deducted for completed order',
                    )
                    StockMovement.objects.filter(pk=mv_out.pk).update(created_at=order_dt)

                    product.stock_quantity += qty
                    product.save(update_fields=['stock_quantity', 'updated_at'])
                    mv_in = StockMovement.objects.create(
                        product=product,
                        movement_type='IN',
                        quantity=qty,
                        notes='Stock restored for cancelled order',
                    )
                    StockMovement.objects.filter(pk=mv_in.pk).update(
                        created_at=order_dt + timedelta(minutes=30)
                    )

            Order.objects.filter(pk=order.pk).update(
                status='cancelled',
                order_date=order_dt,
                created_at=order_dt,
                updated_at=order_dt,
            )

    def _generate_receipts(self, completed_orders, staff_user, rng, now):
        # Generate permanent receipts for 218 of 220 completed orders; leave the newest 2 without receipts
        eligible = completed_orders[:218]
        for idx, order in enumerate(eligible):
            receipt, _ = Receipt.objects.get_or_create(
                order=order,
                defaults={'issued_by': staff_user},
            )
            issued_dt = min(now, order.order_date + timedelta(minutes=rng.randint(2, 45)))
            update_fields = {'issued_at': issued_dt}

            # Showcase reprint tracking on ~18 receipts
            if idx % 12 == 0:
                reprints = rng.randint(1, 3)
                last_print_dt = min(now, issued_dt + timedelta(hours=rng.randint(1, 48)))
                update_fields['reprint_count'] = reprints
                update_fields['last_printed_at'] = last_print_dt

            Receipt.objects.filter(pk=receipt.pk).update(**update_fields)

        return Receipt.objects.filter(order__in=eligible).count()

    def _verify_stock_reconciliation(self, products):
        product_ids = [p.id for p in products]
        movements = (
            StockMovement.objects.filter(product_id__in=product_ids)
            .values('product_id', 'movement_type')
            .annotate(total=Sum('quantity'))
        )
        totals_by_product = {pid: {'IN': 0, 'OUT': 0} for pid in product_ids}
        for row in movements:
            totals_by_product[row['product_id']][row['movement_type']] = row['total'] or 0

        for product in Product.objects.filter(id__in=product_ids):
            ledger = totals_by_product[product.id]
            expected_stock = ledger['IN'] - ledger['OUT']
            if product.stock_quantity != expected_stock:
                raise CommandError(
                    f'Stock reconciliation failed for {product.sku}: '
                    f'product.stock_quantity={product.stock_quantity}, '
                    f'ledger(IN {ledger["IN"]} - OUT {ledger["OUT"]})={expected_stock}'
                )
