# RetailIQ – Retail Management System

RetailIQ is a backend-focused Retail Management System built using Django REST Framework and PostgreSQL. It helps shop owners and authorized staff manage daily retail operations, including products, inventory, customers, orders, and sales analytics.

The system focuses on inventory automation, reliable order processing, secure API access, and business performance analysis.

## Features

- Product and category management
- Customer record management
- Order creation and management by authorized staff
- Automatic stock deduction when orders are completed
- Automatic stock restoration when orders are cancelled
- Stock movement tracking
- JWT-based authentication
- Role-based API permissions
- Revenue and profit analysis
- Top-selling product analysis
- Monthly and category-wise sales reports
- Low-stock and out-of-stock monitoring
- Inventory valuation and business summaries

## Technology Stack

**Backend**
- Python
- Django
- Django REST Framework

**Database**
- PostgreSQL

**Authentication**
- JSON Web Token (JWT)
- Django REST Framework Simple JWT

**Data Analysis**
- Pandas
- NumPy

**Testing and Development Tools**
- Django Test Framework
- Postman
- Git and GitHub
- Visual Studio Code

## Project Structure

```text
RetailIQ/
│
├── analytics/       # Sales and business analytics
├── config/          # Django project configuration
├── customers/       # Customer record management
├── inventory/       # Stock management and movements
├── orders/          # Order processing and management
├── products/        # Product and category management
├── manage.py
├── .gitignore
└── README.md
```
## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/Np930-cpu/RetailIQ.git
cd RetailIQ
```

### 2. Create a virtual environment

```bash
python -m venv env
```

Activate it on Windows:

```bash
env\Scripts\activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure environment variables

Create a `.env` file in the project root and configure:

```env
DJANGO_SECRET_KEY=your-secret-key
DB_PASSWORD=your-postgresql-password
```

Never commit your actual `.env` file or secrets to GitHub.

### 5. Configure PostgreSQL

Create a PostgreSQL database named:

```text
retailiq_db
```

Ensure the database settings in `config/settings.py` match your local PostgreSQL configuration.

### 6. Apply database migrations

```bash
python manage.py migrate
```

### 7. Create a superuser

```bash
python manage.py createsuperuser
```

### 8. Run the development server

```bash
python manage.py runserver
```

The application will be available at:

```text
http://127.0.0.1:8000/
```