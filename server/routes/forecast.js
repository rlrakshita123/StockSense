const express = require("express");
const axios = require("axios");
const Sale = require("../models/Sale");
const Forecast = require("../models/Forecast");
const Product = require("../models/Product");
const { authMiddleware } = require("../middleware/auth");

const router = express.Router();

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || "http://localhost:8000";

// POST /api/forecast/generate
router.post("/generate", authMiddleware, async (req, res) => {
  try {
    const { productId, periods = 30 } = req.body;

    if (!productId) {
      return res.status(400).json({ success: false, message: "productId is required." });
    }

    if (![30, 60, 90].includes(Number(periods))) {
      return res.status(400).json({ success: false, message: "periods must be 30, 60, or 90." });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    // Fetch historical sales data
    const sales = await Sale.find({ productId }).sort({ date: 1 });

    if (sales.length < 10) {
      return res.status(400).json({
        success: false,
        message: "At least 10 days of sales data required for forecasting.",
      });
    }

    const history = sales.map((s) => ({
      ds: s.date.toISOString().split("T")[0],
      y: s.unitsSold,
    }));

    // Call FastAPI ML service
    let mlResponse;
    try {
      mlResponse = await axios.post(
        `${ML_SERVICE_URL}/forecast`,
        { product_id: productId, history, periods: Number(periods) },
        { timeout: 120000 } // 2 minute timeout for large datasets
      );
    } catch (mlErr) {
      const detail = mlErr.response?.data?.detail || mlErr.message;
      return res.status(502).json({
        success: false,
        message: "ML service error",
        detail,
      });
    }

    const { forecast, accuracy } = mlResponse.data;

    // Upsert forecast in database
    const savedForecast = await Forecast.findOneAndUpdate(
      { productId, period: Number(periods) },
      {
        productId,
        period: Number(periods),
        forecastedData: forecast,
        accuracy,
        generatedAt: new Date(),
      },
      { upsert: true, new: true }
    );

    res.json({
      success: true,
      message: "Forecast generated successfully",
      forecast: savedForecast,
      productName: product.name,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
});

// GET /api/forecast/:productId
router.get("/:productId", authMiddleware, async (req, res) => {
  try {
    const { period = 30 } = req.query;
    const forecast = await Forecast.findOne({
      productId: req.params.productId,
      period: Number(period),
    }).populate("productId", "name category stock");

    if (!forecast) {
      return res.status(404).json({ success: false, message: "No forecast found. Please generate one first." });
    }

    res.json({ success: true, forecast });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
});

// GET /api/forecast/all/alerts
router.get("/all/alerts", authMiddleware, async (req, res) => {
  try {
    const products = await Product.find({ isActive: true });
    const alerts = [];

    for (const product of products) {
      // Get most recent 30-day forecast
      const forecast = await Forecast.findOne({ productId: product._id, period: 30 })
        .sort({ generatedAt: -1 });

      if (forecast && forecast.forecastedData.length > 0) {
        const totalPredictedDemand = forecast.forecastedData.reduce(
          (sum, f) => sum + f.yhat,
          0
        );
        const avgDailyDemand = totalPredictedDemand / forecast.forecastedData.length;
        const projectedMonthlyDemand = Math.round(totalPredictedDemand);

        if (projectedMonthlyDemand > product.stock) {
          const shortage = projectedMonthlyDemand - product.stock;
          const reorderQuantity = Math.round(shortage * 1.2); // 20% safety buffer

          alerts.push({
            productId: product._id,
            productName: product.name,
            category: product.category,
            currentStock: product.stock,
            projectedDemand: projectedMonthlyDemand,
            shortage,
            reorderQuantity,
            severity: shortage > product.stock * 0.5 ? "critical" : "warning",
            avgDailyDemand: Math.round(avgDailyDemand),
          });
        }
      }
    }

    alerts.sort((a, b) => b.shortage - a.shortage);
    res.json({ success: true, count: alerts.length, alerts });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
});

module.exports = router;
