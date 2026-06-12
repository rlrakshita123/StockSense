const express = require("express");
const Sale = require("../models/Sale");
const Product = require("../models/Product");
const { authMiddleware } = require("../middleware/auth");

const router = express.Router();

// POST /api/sales/add
router.post("/add", authMiddleware, async (req, res) => {
  try {
    const { productId, date, unitsSold } = req.body;

    if (!productId || !date || unitsSold === undefined) {
      return res.status(400).json({ success: false, message: "productId, date, and unitsSold are required." });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    // Check if entry for this date already exists — update if so
    const existing = await Sale.findOne({ productId, date: new Date(date) });
    let sale;
    if (existing) {
      existing.unitsSold = unitsSold;
      sale = await existing.save();
    } else {
      sale = await Sale.create({ productId, date: new Date(date), unitsSold });
    }

    res.status(201).json({ success: true, message: "Sales data saved.", sale });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
});

// POST /api/sales/bulk
router.post("/bulk", authMiddleware, async (req, res) => {
  try {
    const { productId, salesData } = req.body;
    if (!productId || !Array.isArray(salesData)) {
      return res.status(400).json({ success: false, message: "productId and salesData array required." });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    const ops = salesData.map((s) => ({
      updateOne: {
        filter: { productId, date: new Date(s.date) },
        update: { $set: { unitsSold: s.unitsSold } },
        upsert: true,
      },
    }));

    await Sale.bulkWrite(ops);
    res.json({ success: true, message: `${salesData.length} sales records saved.` });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
});

// GET /api/sales/:productId
router.get("/:productId", authMiddleware, async (req, res) => {
  try {
    const { startDate, endDate, limit } = req.query;
    let filter = { productId: req.params.productId };

    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }

    let query = Sale.find(filter).sort({ date: 1 });
    if (limit) query = query.limit(parseInt(limit));

    const sales = await query;
    res.json({ success: true, count: sales.length, sales });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
});

// GET /api/sales/summary/all
router.get("/summary/all", authMiddleware, async (req, res) => {
  try {
    const summary = await Sale.aggregate([
      {
        $group: {
          _id: "$productId",
          totalUnits: { $sum: "$unitsSold" },
          avgDailySales: { $avg: "$unitsSold" },
          maxDailySales: { $max: "$unitsSold" },
          totalDays: { $count: {} },
        },
      },
      {
        $lookup: {
          from: "products",
          localField: "_id",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: "$product" },
      {
        $project: {
          productName: "$product.name",
          category: "$product.category",
          totalUnits: 1,
          avgDailySales: { $round: ["$avgDailySales", 2] },
          maxDailySales: 1,
          totalDays: 1,
        },
      },
      { $sort: { totalUnits: -1 } },
    ]);

    res.json({ success: true, summary });
  } catch (err) {
    res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
});

module.exports = router;
