const mongoose = require("mongoose");

const ForecastPointSchema = new mongoose.Schema(
  {
    ds: String,
    yhat: Number,
    yhat_lower: Number,
    yhat_upper: Number,
  },
  { _id: false }
);

const ForecastSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    period: {
      type: Number,
      enum: [30, 60, 90],
      default: 30,
    },
    forecastedData: [ForecastPointSchema],
    accuracy: {
      type: Number,
      default: null,
    },
    generatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Keep only the latest forecast per product+period
ForecastSchema.index({ productId: 1, period: 1 });

module.exports = mongoose.model("Forecast", ForecastSchema);
