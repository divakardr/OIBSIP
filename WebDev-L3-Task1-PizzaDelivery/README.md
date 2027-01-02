# PizzaHub — Full-Stack Pizza Ordering & Inventory Platform

A production-grade MERN application with separate User & Admin portals, a 4-step custom pizza builder with live layered SVG preview, Razorpay test-mode checkout, real-time Socket.IO order tracking, automatic inventory deduction, and `node-cron` low-stock email alerts.

## Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS v4, React Router v7, Socket.IO Client, Lucide Icons
- **Backend:** Node.js, Express, MongoDB + Mongoose, JWT + HttpOnly cookies, Socket.IO, Razorpay SDK, Nodemailer, `node-cron`
- **Security:** `bcryptjs` password hashing, SHA-256 hashed verification/reset tokens, HMAC-SHA256 payment signature verification, Helmet, CORS, rate limiting, role-separated authentication

## Feature Checklist

### User Side
- [x] User registration with email verification (`POST /api/auth/register`, `GET /api/auth/verify-email/:token`)
- [x] User login with JWT-based authorization (HttpOnly cookie + Bearer token)
- [x] Forgot password flow with expiring email reset link
- [x] Dashboard displaying available signature pizza varieties with search & filters
- [x] 4-step Custom Pizza Builder with live layered SVG preview & real-time stock checks:
  - Step 1: 5 Pizza Bases
  - Step 2: 5 Sauces
  - Step 3: 5 Cheese Types
  - Step 4: Multi-select Vegetables (10 options)
- [x] Order Summary page before payment with itemized breakdown & delivery address
- [x] Razorpay checkout integration (live test SDK when keys are configured; HMAC-SHA256 verified Test Mode Simulator when blank)
- [x] Real-time order status tracker (`Order Received → In Kitchen → Sent to Delivery → Delivered`) via Socket.IO + polling fallback

### Admin Side
- [x] Separate Admin login portal (`/admin/login`) — completely inaccessible from user registration
- [x] Inventory dashboard for Pizza Bases, Sauces, Cheeses, and Vegetables
- [x] Atomic automatic stock deduction on every confirmed order (both custom and signature pizzas)
- [x] Manual stock updates, quick restock (`+25`), configurable low-stock thresholds, unit prices, and stock movement logs
- [x] Automated low-stock email notifications via `node-cron` + manual **Run Stock Check Now** trigger + HTML email log viewer
- [x] Live Order Management panel with real-time incoming alerts and one-click status updates
- [x] Instant real-time status reflection on the customer's dashboard and order tracking page

## Getting Started

### 1. Prerequisites
- Node.js 18+ (tested on Node v24)
- MongoDB (local `mongod` OR a free MongoDB Atlas cluster URI)

### 2. Environment Setup
Review `server/.env` (created from `server/.env.example`):

```env
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/pizzahub
JWT_SECRET=replace-with-a-long-random-secret-key

ADMIN_NAME=PizzaHub Admin
ADMIN_EMAIL=admin@pizzahub.local
ADMIN_PASSWORD=Admin@12345

# Optional: Live SMTP for Nodemailer (leave blank to inspect emails in Dev Outbox / Admin Alerts)
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=

# Optional: Razorpay Test Mode Keys (leave blank to use built-in HMAC-verified simulator)
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=

# node-cron low-stock check schedule (default: every 15 minutes)
STOCK_ALERT_CRON=*/15 * * * *
```

### 3. Install Dependencies
```bash
npm run install:all
```

### 4. Start Backend & Frontend
In terminal 1 (API server — automatically connects to MongoDB, seeds admin + 25 inventory items + 6 signature pizzas, and starts the `node-cron` job):
```bash
npm run dev:server
```

In terminal 2 (React app):
```bash
npm run dev:client
```

Open:
- **Customer Storefront:** `http://localhost:5173`
- **Admin Console:** `http://localhost:5173/admin/login`
  - Default seeded credentials: `admin@pizzahub.local` / `Admin@12345`

## Built-In Local Dev Convenience
- **No SMTP needed to test emails:** When `SMTP_*` env vars are blank, verification links, password reset links, and low-stock cron alerts are stored in MongoDB's `EmailLog` collection, displayed directly in the registration/reset confirmation screens, and previewable inside **Admin → Alerts & Emails**.
- **No Razorpay keys needed to test payments:** When `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` are blank, checkout opens a clearly labeled **Razorpay Test Mode Simulator** where clicking **Success** verifies a real HMAC-SHA256 signature on the backend, decrements inventory atomically, and confirms the order. Add your real `rzp_test_*` keys to `server/.env` to switch seamlessly to the live Razorpay Checkout SDK.
- **Sample Low-Stock Items Seeded:** Three items (`Neapolitan Sourdough` = 16, `Genovese Basil Pesto` = 12, `Roasted Garlic` = 18) start below threshold so you can immediately verify low-stock badges and the `node-cron` email alert preview in **Admin → Alerts & Emails**.
