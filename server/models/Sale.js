const mongoose = require("mongoose");

const SaleSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product ID is required"],
    },
    date: {
      type: Date,
      required: [true, "Sale date is required"],
    },
    unitsSold: {
      type: Number,
      required: [true, "Units sold is required"],
      min: [0, "Units sold cannot be negative"],
    },
  },
  { timestamps: true }
);

// Compound index for efficient querying
SaleSchema.index({ productId: 1, date: 1 });

module.exports = mongoose.model("Sale", SaleSchema);
