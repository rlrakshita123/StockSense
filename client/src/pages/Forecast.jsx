import React, { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BarChart3, RefreshCw, TrendingUp, Calendar, Target, ChevronDown } from 'lucide-react';
import api from '../api/axiosConfig';
import toast from 'react-hot-toast';
import { format, parseISO } from 'date-fns';
import {
  ComposedChart, Area, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, ReferenceLine,
} from 'recharts';

const PERIODS = [
  { value: 30, label: '30 Days' },
  { value: 60, label: '60 Days' },
  { value: 90, label: '90 Days' },
];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="custom-tooltip">
        <p className="text-xs text-gray-400 mb-2 font-medium">{label}</p>
        {payload.map((p, i) => (
          <p key={i} className="text-sm" style={{ color: p.color }}>
            {p.name}: <span className="font-bold">{typeof p.value === 'number' ? Math.round(p.value) : p.value}</span>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function Forecast() {
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [period, setPeriod] = useState(30);
  const [forecast, setForecast] = useState(null);
  const [historicalSales, setHistoricalSales] = useState([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [chartData, setChartData] = useState([]);

  useEffect(() => {
    api.get('/api/products').then((res) => {
      const prods = res.data.products || [];
      setProducts(prods);
      if (prods.length > 0) setSelectedProduct(prods[0]._id);
    });
  }, []);

  // Load existing forecast when product/period changes
  const loadForecast = useCallback(async () => {
    if (!selectedProduct) return;
    setLoading(true);
    try {
      const [forecastRes, salesRes] = await Promise.allSettled([
        api.get(`/api/forecast/${selectedProduct}?period=${period}`),
        api.get(`/api/sales/${selectedProduct}`),
      ]);

      const salesData = salesRes.status === 'fulfilled' ? salesRes.value.data.sales || [] : [];
      setHistoricalSales(salesData);

      if (forecastRes.status === 'fulfilled') {
        const f = forecastRes.value.data.forecast;
        setForecast(f);
        buildChartData(salesData, f.forecastedData || []);
      } else {
        setForecast(null);
        setChartData([]);
      }
    } catch {
      setForecast(null);
      setChartData([]);
    } finally {
      setLoading(false);
    }
  }, [selectedProduct, period]);

  useEffect(() => { loadForecast(); }, [loadForecast]);

  const buildChartData = (sales, forecastData) => {
    // Take last 60 days of sales
    const recentSales = sales.slice(-60).map((s) => ({
      date: format(parseISO(s.date.split('T')[0]), 'MMM d'),
      actual: s.unitsSold,
    }));

    const forecastFormatted = forecastData.map((f) => ({
      date: format(parseISO(f.ds), 'MMM d'),
      forecast: Math.round(f.yhat),
      lower: Math.round(f.yhat_lower),
      upper: Math.round(f.yhat_upper),
    }));

    setChartData([...recentSales, ...forecastFormatted]);
  };

  const handleGenerate = async () => {
    if (!selectedProduct) { toast.error('Select a product'); return; }
    if (historicalSales.length < 10) {
      toast.error('At least 10 days of sales data needed. Add sales data first!');
      return;
    }
    setGenerating(true);
    try {
      const res = await api.post('/api/forecast/generate', {
        productId: selectedProduct,
        periods: period,
      });
      setForecast(res.data.forecast);
      buildChartData(historicalSales, res.data.forecast?.forecastedData || []);
      toast.success(`${period}-day forecast generated!`);
    } catch (err) {
      toast.error(err.response?.data?.message || err.response?.data?.detail || 'Forecast failed');
    } finally {
      setGenerating(false);
    }
  };

  const selectedProductObj = products.find((p) => p._id === selectedProduct);
  const totalForecasted = forecast?.forecastedData?.reduce((s, f) => s + f.yhat, 0) || 0;
  const avgDailyDemand = forecast?.forecastedData?.length
    ? totalForecasted / forecast.forecastedData.length : 0;

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Demand Forecast</h2>
          <p className="text-gray-500 text-sm mt-0.5">AI-powered predictions using Facebook Prophet</p>
        </div>
        {forecast?.accuracy && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg" style={{ background: 'rgba(167,139,250,0.1)', border: '1px solid rgba(167,139,250,0.2)' }}>
            <Target size={14} className="text-purple-400" />
            <span className="text-purple-400 text-sm font-semibold">{forecast.accuracy}% Accuracy</span>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="card p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center">
        <div className="flex-1">
          <label className="label">Select Product</label>
          <div className="relative">
            <select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              className="input-field select"
            >
              {products.map((p) => (
                <option key={p._id} value={p._id}>{p.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="label">Forecast Period</label>
          <div className="flex gap-2">
            {PERIODS.map((p) => (
              <motion.button
                key={p.value}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setPeriod(p.value)}
                className="px-4 py-2 rounded-lg text-sm font-semibold transition-all"
                style={period === p.value ? {
                  background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
                  color: 'white',
                  boxShadow: '0 4px 12px rgba(59,130,246,0.3)',
                } : {
                  background: 'rgba(255,255,255,0.05)',
                  color: '#9ca3af',
                  border: '1px solid rgba(255,255,255,0.08)',
                }}
              >
                {p.label}
              </motion.button>
            ))}
          </div>
        </div>

        <div className="flex gap-2 sm:mt-5">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleGenerate}
            disabled={generating}
            className="btn-primary"
          >
            {generating ? (
              <><div className="spinner" />Forecasting...</>
            ) : (
              <><BarChart3 size={15} />Generate Forecast</>
            )}
          </motion.button>
          <button onClick={loadForecast} disabled={loading} className="btn-secondary px-3">
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Stats row */}
      {forecast && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-2 sm:grid-cols-4 gap-4"
        >
          {[
            { label: 'Total Forecasted', value: Math.round(totalForecasted).toLocaleString(), icon: TrendingUp, color: '#3b82f6' },
            { label: 'Avg Daily Demand', value: Math.round(avgDailyDemand), icon: BarChart3, color: '#a78bfa' },
            { label: 'Current Stock', value: selectedProductObj?.stock?.toLocaleString() || '-', icon: Calendar, color: '#34d399' },
            { label: 'Model Accuracy', value: forecast.accuracy ? `${forecast.accuracy}%` : 'N/A', icon: Target, color: '#fbbf24' },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
              className="card p-4"
            >
              <div className="flex items-center gap-2 mb-2">
                <stat.icon size={15} style={{ color: stat.color }} />
                <span className="text-gray-500 text-xs">{stat.label}</span>
              </div>
              <p className="text-white font-bold text-xl">{stat.value}</p>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Chart */}
      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="chart-container flex items-center justify-center h-72"
          >
            <div className="text-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
              >
                <BarChart3 size={36} className="text-blue-400 mx-auto mb-3" />
              </motion.div>
              <p className="text-gray-400 text-sm">Loading forecast...</p>
            </div>
          </motion.div>
        ) : chartData.length > 0 ? (
          <motion.div
            key={`chart-${selectedProduct}-${period}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.4 }}
            className="chart-container"
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-white font-semibold">
                  {selectedProductObj?.name} — {period}-Day Forecast
                </h3>
                <p className="text-gray-500 text-xs mt-0.5">
                  Historical sales + AI-predicted demand with 95% confidence intervals
                </p>
              </div>
              {forecast?.generatedAt && (
                <p className="text-gray-600 text-xs">
                  Generated: {format(parseISO(forecast.generatedAt.split('T')[0]), 'MMM d, yyyy')}
                </p>
              )}
            </div>

            <ResponsiveContainer width="100%" height={350}>
              <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
                <defs>
                  <linearGradient id="actualForecastGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="forecastBandGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a78bfa" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#a78bfa" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 10 }} axisLine={false} tickLine={false} interval={Math.floor(chartData.length / 10)} />
                <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12, color: '#9ca3af', paddingTop: 16 }} />
                <Area type="monotone" dataKey="upper" name="Upper Bound" stroke="transparent" fill="url(#forecastBandGrad)" legendType="none" />
                <Area type="monotone" dataKey="lower" name="Lower Bound" stroke="transparent" fill="white" fillOpacity={0} legendType="none" />
                <Area type="monotone" dataKey="actual" name="Actual Sales" stroke="#3b82f6" strokeWidth={2} fill="url(#actualForecastGrad)" dot={false} />
                <Line type="monotone" dataKey="forecast" name="Forecasted Demand" stroke="#a78bfa" strokeWidth={2} dot={false} strokeDasharray="6 3" />
              </ComposedChart>
            </ResponsiveContainer>

            <div className="mt-4 flex flex-wrap gap-3 text-xs text-gray-500">
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-0.5 inline-block" style={{ background: '#3b82f6' }} />
                Historical sales data
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-0.5 inline-block border-t-2 border-dashed" style={{ borderColor: '#a78bfa' }} />
                AI forecast (Prophet)
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-3 inline-block rounded-sm opacity-40" style={{ background: '#a78bfa' }} />
                95% confidence interval
              </span>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="chart-container flex items-center justify-center h-72"
          >
            <div className="text-center">
              <BarChart3 size={48} className="text-gray-600 mx-auto mb-3" />
              <p className="text-gray-400 font-medium">No forecast generated yet</p>
              <p className="text-gray-600 text-sm mt-1">Select a product and click "Generate Forecast"</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
