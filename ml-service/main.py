from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import pandas as pd
from prophet import Prophet
import logging
import warnings
import os
from dotenv import load_dotenv

load_dotenv()

warnings.filterwarnings("ignore")
logging.getLogger("prophet").setLevel(logging.ERROR)
logging.getLogger("cmdstanpy").setLevel(logging.ERROR)

app = FastAPI(
    title="StockSense ML Service",
    description="Demand Forecasting API using Facebook Prophet",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class HistoryPoint(BaseModel):
    ds: str  # date string YYYY-MM-DD
    y: float  # units sold


class ForecastRequest(BaseModel):
    product_id: str
    history: List[HistoryPoint]
    periods: Optional[int] = 30  # 30, 60, or 90


class ForecastPoint(BaseModel):
    ds: str
    yhat: float
    yhat_lower: float
    yhat_upper: float


class ForecastResponse(BaseModel):
    product_id: str
    periods: int
    forecast: List[ForecastPoint]
    accuracy: Optional[float] = None


@app.get("/")
def health_check():
    return {"status": "healthy", "service": "StockSense ML Service", "version": "1.0.0"}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/forecast", response_model=ForecastResponse)
def generate_forecast(request: ForecastRequest):
    if len(request.history) < 10:
        raise HTTPException(
            status_code=400,
            detail="At least 10 historical data points are required for forecasting."
        )

    try:
        # Prepare dataframe
        df = pd.DataFrame([{"ds": h.ds, "y": h.y} for h in request.history])
        df["ds"] = pd.to_datetime(df["ds"])
        df["y"] = pd.to_numeric(df["y"], errors="coerce").fillna(0)
        df = df.sort_values("ds").reset_index(drop=True)

        # Remove duplicates by averaging
        df = df.groupby("ds", as_index=False)["y"].mean()

        # Initialize and fit Prophet model
        model = Prophet(
            yearly_seasonality=True,
            weekly_seasonality=True,
            daily_seasonality=False,
            seasonality_mode="multiplicative",
            changepoint_prior_scale=0.05,
            seasonality_prior_scale=10,
            interval_width=0.95,
        )

        # Add Indian festival seasonality
        model.add_seasonality(
            name="monthly",
            period=30.5,
            fourier_order=5
        )

        model.fit(df)

        # Make future dataframe
        future = model.make_future_dataframe(periods=request.periods, freq="D")
        forecast_df = model.predict(future)

        # Extract only the future portion
        last_historical_date = df["ds"].max()
        future_forecast = forecast_df[forecast_df["ds"] > last_historical_date].copy()

        # Clamp negative values to 0
        future_forecast["yhat"] = future_forecast["yhat"].clip(lower=0)
        future_forecast["yhat_lower"] = future_forecast["yhat_lower"].clip(lower=0)
        future_forecast["yhat_upper"] = future_forecast["yhat_upper"].clip(lower=0)

        # Calculate a simple accuracy metric (MAPE on historical data)
        historical_forecast = forecast_df[forecast_df["ds"] <= last_historical_date].copy()
        merged = df.merge(historical_forecast[["ds", "yhat"]], on="ds", how="inner")
        
        accuracy = None
        if len(merged) > 0 and merged["y"].sum() > 0:
            mape = (abs(merged["y"] - merged["yhat"]) / merged["y"].replace(0, 1)).mean()
            accuracy = round(max(0, (1 - mape) * 100), 2)

        forecast_points = [
            ForecastPoint(
                ds=row["ds"].strftime("%Y-%m-%d"),
                yhat=round(float(row["yhat"]), 2),
                yhat_lower=round(float(row["yhat_lower"]), 2),
                yhat_upper=round(float(row["yhat_upper"]), 2),
            )
            for _, row in future_forecast.iterrows()
        ]

        return ForecastResponse(
            product_id=request.product_id,
            periods=request.periods,
            forecast=forecast_points,
            accuracy=accuracy,
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Forecasting error: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    host = os.getenv("HOST", "0.0.0.0")
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host=host, port=port, reload=True)
