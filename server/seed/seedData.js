const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Product = require("../models/Product");
const Sale = require("../models/Sale");

// Seeded random number generator for reproducibility
class SeededRandom {
  constructor(seed) {
    this.seed = seed;
  }
  next() {
    this.seed = (this.seed * 1664525 + 1013904223) & 0xffffffff;
    return ((this.seed >>> 0) / 0x100000000);
  }
  normal(mean = 0, std = 1) {
    const u1 = this.next();
    const u2 = this.next();
    const z = Math.sqrt(-2.0 * Math.log(u1 + 1e-10)) * Math.cos(2.0 * Math.PI * u2);
    return mean + z * std;
  }
}

const rng = new SeededRandom(42);

// Generate date range
function dateRange(startDate, endDate) {
  const dates = [];
  let curr = new Date(startDate);
  while (curr <= endDate) {
    dates.push(new Date(curr));
    curr.setDate(curr.getDate() + 1);
  }
  return dates;
}

// Check if date falls in a festival window
function getFestivalMultiplier(date) {
  const month = date.getMonth() + 1;
  const day = date.getDate();

  // Diwali season: Oct 20 - Nov 5
  if ((month === 10 && day >= 20) || (month === 11 && day <= 5)) return 2.4;
  // Christmas week: Dec 22 - Dec 31
  if (month === 12 && day >= 22) return 2.0;
  // New Year week: Jan 1 - Jan 7
  if (month === 1 && day <= 7) return 1.8;
  // Valentine's Day: Feb 10-16
  if (month === 2 && day >= 10 && day <= 16) return 1.3;
  // Independence Day: Aug 13-15
  if (month === 8 && day >= 13 && day <= 15) return 1.25;
  // Republic Day: Jan 24-26
  if (month === 1 && day >= 24 && day <= 26) return 1.2;
  // Summer sale: Jun 1-15
  if (month === 6 && day <= 15) return 1.4;
  // Big Billion Days: Oct 7-12
  if (month === 10 && day >= 7 && day <= 12) return 1.9;

  return 1.0;
}

// Weekend multiplier
function getWeekendMultiplier(date) {
  const dow = date.getDay();
  if (dow === 0) return 1.35; // Sunday
  if (dow === 6) return 1.25; // Saturday
  if (dow === 5) return 1.1;  // Friday
  return 1.0;
}

// Gradual growth trend (1% per month)
function getGrowthMultiplier(date, startDate) {
  const monthsElapsed =
    (date.getFullYear() - startDate.getFullYear()) * 12 +
    (date.getMonth() - startDate.getMonth());
  return 1 + monthsElapsed * 0.01;
}

// Generate daily sales for one product
function generateSalesData(baseDailySales, startDate, endDate) {
  const dates = dateRange(startDate, endDate);
  return dates.map((date) => {
    const festival = getFestivalMultiplier(date);
    const weekend = getWeekendMultiplier(date);
    const growth = getGrowthMultiplier(date, startDate);

    // Noise: ±20%
    const noise = 1 + rng.normal(0, 0.12);

    const units = Math.max(
      0,
      Math.round(baseDailySales * festival * weekend * growth * noise)
    );

    return {
      date: date.toISOString().split("T")[0],
      unitsSold: units,
    };
  });
}

const PRODUCTS = [
  {
    name: "Wireless Earbuds Pro",
    category: "Electronics",
    price: 3499,
    stock: 850,   // LOW — will trigger alert
    description: "Premium noise-cancelling wireless earbuds with 24hr battery life",
    baseDailySales: 18,
  },
  {
    name: "Men's Premium Hoodie",
    category: "Clothing",
    price: 1299,
    stock: 2200,
    description: "Soft fleece hoodie available in 8 colors",
    baseDailySales: 35,
  },
  {
    name: "Performance Running Shoes",
    category: "Footwear",
    price: 4999,
    stock: 600,   // LOW — will trigger alert
    description: "Lightweight responsive running shoes with foam cushioning",
    baseDailySales: 22,
  },
  {
    name: "Leather Bifold Wallet",
    category: "Accessories",
    price: 899,
    stock: 1800,
    description: "Slim genuine leather wallet with RFID blocking",
    baseDailySales: 28,
  },
  {
    name: "Digital Air Fryer 5L",
    category: "Home & Kitchen",
    price: 5499,
    stock: 400,   // LOW — will trigger alert
    description: "5-litre digital air fryer with 8 preset cooking modes",
    baseDailySales: 12,
  },
  {
    name: "Premium Yoga Mat",
    category: "Sports",
    price: 1599,
    stock: 950,
    description: "Non-slip eco-friendly 6mm thick yoga mat with carry strap",
    baseDailySales: 20,
  },
];

async function seedDatabase() {
  try {
    console.log("🌱 Checking if seed is needed...");

    const productCount = await Product.countDocuments();
    if (productCount > 0) {
      console.log(`✅ Database already seeded (${productCount} products found). Skipping.`);
      return;
    }

    console.log("🌱 Seeding ShopSmart database...");

    // ── USERS ────────────────────────────────────────────────────────────────
    const salt = await bcrypt.genSalt(12);
    const adminPassword = await bcrypt.hash("admin123", salt);
    const managerPassword = await bcrypt.hash("manager123", salt);

    await User.deleteMany({});
    await User.insertMany([
      {
        name: "Admin User",
        email: "admin@shopsmart.com",
        password: adminPassword,
        role: "admin",
      },
      {
        name: "Store Manager",
        email: "manager@shopsmart.com",
        password: managerPassword,
        role: "manager",
      },
    ]);
    console.log("  ✓ Users seeded (admin@shopsmart.com / admin123)");

    // ── PRODUCTS ─────────────────────────────────────────────────────────────
    const startDate = new Date("2024-01-01");
    const endDate = new Date("2024-12-31");

    const salesBulk = [];

    for (const pData of PRODUCTS) {
      const { baseDailySales, ...productFields } = pData;
      const product = await Product.create(productFields);

      const salesData = generateSalesData(baseDailySales, startDate, endDate);
      for (const s of salesData) {
        salesBulk.push({
          productId: product._id,
          date: new Date(s.date),
          unitsSold: s.unitsSold,
        });
      }
      console.log(`  ✓ ${product.name}: ${salesData.length} days of sales generated`);
    }

    // ── SALES (bulk insert) ───────────────────────────────────────────────────
    await Sale.deleteMany({});
    await Sale.insertMany(salesBulk, { ordered: false });
    console.log(`  ✓ ${salesBulk.length} total sales records inserted`);

    console.log("✅ Database seeded successfully!");
    console.log("   Login: admin@shopsmart.com / admin123");
    console.log("   Login: manager@shopsmart.com / manager123");
  } catch (err) {
    console.error("❌ Seeding error:", err.message);
  }
}

module.exports = seedDatabase;
