# FRAGRANCE – Luxury Perfume E-Commerce Platform

## Project Overview

FRAGRANCE is a full-stack luxury perfume e-commerce web application developed to provide customers with a smooth and convenient online shopping experience.

The platform allows customers to explore perfumes and other fragrance products, manage their shopping carts, place orders, make payments, track purchases, and manage their profiles.

It also provides a dedicated admin dashboard to manage products, categories, orders, coupons, customers, and sales reports.

## Key Features

### Customer Features

- User registration and login using email.
- Google authentication.
- Email OTP verification.
- Forgot password and password reset.
- Browse and search products.
- Filter and sort products.
- View product details, images, and available sizes.
- Add products to cart and manage quantities.
- Add and remove wishlist products.
- Apply coupons during checkout.
- Multiple payment options:
  - Cash on Delivery (COD)
  - Razorpay
  - Wallet
- Manage delivery addresses.
- View order history and order details.
- Track order status.
- Cancel eligible orders.
- Request returns for eligible orders.
- Submit and manage product reviews.
- Manage customer profile.
- Referral system with wallet rewards.

### Admin Features

- Secure admin authentication.
- Dashboard analytics.
- Product management.
- Category management.
- Product image and size management.
- Stock and inventory management.
- Order management.
- Order item status management.
- Cancellation and return request management.
- Coupon management.
- Referral management.
- Customer management.
- Sales reports.
- Daily, weekly, monthly, yearly, and custom date-based reports.
- PDF and Excel report downloads.

## Technologies Used

### Frontend

- React.js
- Vite
- JavaScript
- HTML5
- CSS3
- Redux Toolkit
- React Router

### Backend

- Python
- Django
- Django REST Framework
- PostgreSQL
- Simple JWT Authentication
- Cloudinary
- Razorpay Payment Gateway
- Google OAuth
- SMTP Email Service

### Development Tools

- Visual Studio Code
- PyCharm
- Postman
- Git
- GitHub

## Project Structure

```text
FRAGRANCE/
│
├── backend/
│   ├── config/
│   ├── users/
│   ├── user_side/
│   ├── admin_side/
│   ├── manage.py
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── redux/
│   │   ├── services/
│   │   └── assets/
│   ├── public/
│   └── package.json
│
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/shamilkuttikodan123-dotcom/FRAGRANCE.git

cd FRAGRANCE
```

### 2. Backend Setup

Navigate to the backend folder:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv myenv
```

Activate the virtual environment.

**Windows:**

```bash
myenv\Scripts\activate
```

**Linux / Ubuntu:**

```bash
source myenv/bin/activate
```

Install the required dependencies:

```bash
pip install -r requirements.txt
```

Configure the environment variables in a `.env` file.

Run database migrations:

```bash
python manage.py makemigrations
python manage.py migrate
```

Start the Django development server:

```bash
python manage.py runserver
```

Backend server:

```text
http://127.0.0.1:8000/
```

### 3. Frontend Setup

Open another terminal and navigate to the frontend folder:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the Vite development server:

```bash
npm run dev
```

Frontend application:

```text
http://localhost:5173/
```

## Environment Variables

The application requires environment variables for secure configuration.

Examples of required configuration:

- Django secret key
- Database credentials
- Cloudinary credentials
- Razorpay API keys
- Google OAuth Client ID
- Gmail SMTP credentials
- Frontend API base URL

Create `.env` files in the appropriate directories and configure the required values.

**Important:** Never upload actual secret keys, passwords, API credentials, or `.env` files to GitHub.

## Payment Integration

FRAGRANCE supports multiple payment methods:

- Cash on Delivery
- Razorpay online payments
- Wallet payments

Razorpay integration supports payment initiation, payment verification, failed payment handling, and payment retry functionality.

## Order Management

The application provides order management functionality for customers and administrators.

Customers can view their orders, track order progress, cancel eligible orders, and request returns according to the application's order policies.

Administrators can manage individual order item statuses and process eligible cancellation and return requests.

## Sales Reports

The admin dashboard provides sales reports with date-based filtering.

Available report periods:

- Daily
- Weekly
- Monthly
- Yearly
- Custom Date Range

Reports include sales information, order statistics, and discount details, with PDF and Excel export functionality.

## Future Enhancements

- Additional payment integrations.
- Improved product recommendation features.
- Enhanced analytics and reporting.
- Additional customer experience improvements.

## Author

**Shamil K**

GitHub: [shamilkuttikodan123-dotcom](https://github.com/shamilkuttikodan123-dotcom)

## Project

**FRAGRANCE – Luxury Perfume E-Commerce Platform**

Developed as a full-stack web development project.