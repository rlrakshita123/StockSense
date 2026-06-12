# 📊 StockSense — AI-Powered Predictive Demand Forecasting System

A full-stack Industrial Management application for retail/e-commerce demand forecasting using Facebook Prophet ML.

## 🏗️ Architecture

```
StockSense/
├── client/          → React 18 + Tailwind CSS + Framer Motion (port 3000)
├── server/          → Node.js + Express + MongoDB (port 5000)
└── ml-service/      → Python FastAPI + Facebook Prophet (port 8000)
```

## ✨ Features

- 🔐 **JWT Authentication** — Role-based access (Admin / Store Manager)
- 📦 **Product Management** — Full CRUD for 6 product categories
- 📈 **Sales Data** — Manual entry or auto-generate realistic dummy data
- 🤖 **AI Forecasting** — Facebook Prophet ML, 30/60/90-day predictions
- 📊 **Interactive Charts** — Historical sales vs forecast with confidence intervals
- 🚨 **Smart Alerts** — Auto-flag low stock with reorder recommendations
- 📄 **Reports** — Download forecast data as CSV or PDF
- 🎨 **Stunning UI** — Dark mode, glassmorphism, Framer Motion animations

## 🚀 Quick Start Guide

### Prerequisites

Make sure you have these installed:
- **Node.js** v18+ → https://nodejs.org
- **Python** 3.9–3.11 → https://python.org (Prophet does NOT support 3.12+ yet)
- **MongoDB Community** → https://www.mongodb.com/try/download/community
- **pip** (comes with Python)

---

## 📋 Step-by-Step Setup

### Step 1 — Start MongoDB

**Windows:**
```bash
# If MongoDB is installed as a service, it's already running.
# To start manually:
net start MongoDB

# Or run directly:
"C:\Program Files\MongoDB\Server\7.0\bin\mongod.exe" --dbpath="C:\data\db"
```

**Mac/Linux:**
```bash
brew services start mongodb-community
# OR
sudo systemctl start mongod
```

Verify MongoDB is running by opening: `mongodb://localhost:27017` in MongoDB Compass.

---

### Step 2 — Set Up the ML Service (FastAPI + Prophet)

```bash
cd ml-service
```

**Create a virtual environment (recommended):**
```bash
python -m venv venv

# Windows:
venv\Scripts\activate

# Mac/Linux:
source venv/bin/activate
```

**Install dependencies:**
```bash
pip install -r requirements.txt
```

> ⚠️ Prophet installation can take 5–10 minutes. It requires `pystan` which compiles C++ code.
> If you get errors on Windows, install Microsoft C++ Build Tools first:
> https://visualstudio.microsoft.com/visual-cpp-build-tools/

**Create .env file:**
```bash
cp .env.example .env
```

**Start the ML service:**
```bash
python main.py
# OR
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

✅ Verify at: http://localhost:8000 → should show `{"status": "healthy"}`
✅ API docs at: http://localhost:8000/docs

---

### Step 3 — Set Up the Backend (Node.js + Express)

```bash
cd server
```

**Install dependencies:**
```bash
npm install
```

**Create .env file:**
```bash
cp .env.example .env
```

The default `.env` values work out of the box:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/stocksense
JWT_SECRET=stocksense_super_secret_jwt_key_2024
ML_SERVICE_URL=http://localhost:8000
NODE_ENV=development
```

**Start the server:**
```bash
npm run dev
```

✅ The server will:
1. Connect to MongoDB
2. **Auto-seed the database** with 6 ShopSmart products + 365 days of sales data
3. Start listening on port 5000

✅ Verify at: http://localhost:5000 → should show `{"status": "ok"}`

---

### Step 4 — Set Up the Frontend (React)

```bash
cd client
```

**Install dependencies:**
```bash
npm install
```

**Start the dev server:**
```bash
npm run dev
```

✅ App available at: http://localhost:3000

---

## 🔑 Default Login Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@shopsmart.com | admin123 |
| Store Manager | manager@shopsmart.com | manager123 |

---

## 🗃️ Pre-seeded Data (Auto-loaded)

The database is automatically seeded with **ShopSmart** demo data:

| Product | Category | Base Price | Stock |
|---------|----------|-----------|-------|
| Wireless Earbuds Pro | Electronics | ₹3,499 | 850 ⚠️ |
| Men's Premium Hoodie | Clothing | ₹1,299 | 2,200 ✓ |
| Performance Running Shoes | Footwear | ₹4,999 | 600 ⚠️ |
| Leather Bifold Wallet | Accessories | ₹899 | 1,800 ✓ |
| Digital Air Fryer 5L | Home & Kitchen | ₹5,499 | 400 ⚠️ |
| Premium Yoga Mat | Sports | ₹1,599 | 950 ✓ |

- ⚠️ = Low stock (will trigger alerts after forecasting)
- 365 days of realistic daily sales (Jan–Dec 2024)
- Weekend spikes, Diwali/Christmas/Big Billion Days seasonality, growth trend

---

## 🌐 Port Reference

| Service | Port | URL |
|---------|------|-----|
| React Frontend | 3000 | http://localhost:3000 |
| Node.js Backend | 5000 | http://localhost:5000 |
| FastAPI ML | 8000 | http://localhost:8000 |
| MongoDB | 27017 | mongodb://localhost:27017 |

---

## 📱 Application Flow

1. **Login** → Use demo credentials above
2. **Dashboard** → See animated summary cards + sales overview chart
3. **Products** → Browse/add/edit the 6 pre-seeded products
4. **Sales Entry** → Add manual entries OR click "Generate 30 Days" for demo data
5. **Forecast** → Select product → Choose period → Click "Generate Forecast"
   - ⏳ Wait 30–60 seconds for Prophet to train and return results
6. **Alerts** → After generating forecasts, see which products have low stock
7. **Reports** → Download CSV or PDF of any forecast

---

## 🛠️ Troubleshooting

### Prophet installation fails
```bash
# Windows: Install build tools first
pip install pystan==2.19.1.1
pip install prophet

# Alternative: use conda
conda install -c conda-forge prophet
```

### MongoDB connection fails
```bash
# Ensure MongoDB is running
mongod --version
# Create data directory if missing
mkdir C:\data\db
```

### Frontend can't reach backend
- Check that server is running on port 5000
- Check browser console for CORS errors
- Verify `.env` in server has `NODE_ENV=development`

### Forecast takes too long
- Prophet trains on 365 days × products — first run takes 30–60s
- Subsequent runs use cached results from MongoDB

---

## 🔌 API Reference

### Backend (Node.js — port 5000)
```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/products
POST   /api/products
PUT    /api/products/:id
DELETE /api/products/:id
POST   /api/sales/add
POST   /api/sales/bulk
GET    /api/sales/:productId
POST   /api/forecast/generate    ← calls ML service
GET    /api/forecast/:productId
GET    /api/forecast/all/alerts
GET    /api/sales/summary/all
```

### ML Service (FastAPI — port 8000)
```
GET  /          → health check
GET  /health    → status
POST /forecast  → generate forecast
     Body: { "product_id": "...", "history": [{"ds": "YYYY-MM-DD", "y": 42}], "periods": 30 }
GET  /docs      → Swagger UI
```

---

## 📦 Tech Stack Summary

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Tailwind CSS, Framer Motion, Recharts |
| Backend | Node.js, Express.js, Mongoose, JWT, bcrypt |
| Database | MongoDB 7+ |
| ML Service | Python, FastAPI, Facebook Prophet, Pandas |
| Charts | Recharts (AreaChart, ComposedChart) |
| Auth | JWT (7-day expiry), bcrypt (12 rounds) |
| PDF Reports | jsPDF + jspdf-autotable |

---

## 🎨 UI Features

- **Dark Mode** — Deep navy (`#0A0F1E`) + Electric blue (`#3B82F6`) theme
- **Glassmorphism** — Frosted glass cards and modals
- **Framer Motion** — Staggered card entries, page transitions, pulsing alerts
- **Recharts** — Animated area charts with gradient fills and custom tooltips
- **Responsive** — Works on desktop and tablet

---

*Built with ❤️ for ShopSmart Retail Analytics — Powered by Facebook Prophet*


cd StockSense/ml-service
python -m venv venv
venv\Scripts\activate       # Windows
pip install -r requirements.txt    # takes 5-10 min first time
python main.py              # → http://localhost:8000

cd StockSense/server
npm run dev                 # → http://localhost:5000
                            # Auto-seeds MongoDB + ShopSmart data!

cd StockSense/client
npm run dev                 # → http://localhost:3000
