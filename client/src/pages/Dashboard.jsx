import React, { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Package, AlertTriangle, TrendingUp, Target,
  ArrowUpRight, ArrowDownRight, RefreshCw, Cpu,
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import api from '../api/axiosConfig';
import toast from 'react-hot-toast';
import { format, parseISO } from 'date-fns';

const cardVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: (i) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: 'easeOut' },
  }),
};

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="custom-tooltip">
        <p className="text-xs text-gray-400 mb-1">{label}</p>
        {payload.map((p, i) => (
          <p key={i} className="text-sm font-semibold" style={{ color: p.color }}>
            {p.name}: {Math.round(p.value)}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const [products, setProducts] = useState([]);
  const [summary, setSummary] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [topProduct, setTopProduct] = useState(null);
  const [avgAccuracy, setAvgAccuracy] = useState(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, summaryRes, alertRes] = await Promise.all([
        api.get('/api/products'),
        api.get('/api/sales/summary/all'),
        api.get('/api/forecast/all/alerts'),
      ]);

      setProducts(prodRes.data.products || []);
      const sumData = summaryRes.data.summary || [];
      setSummary(sumData);
      setAlerts(alertRes.data.alerts || []);

      if (sumData.length > 0) setTopProduct(sumData[0]);

      // Fetch sales for top product for chart
      if (sumData.length > 0) {
        const topId = sumData[0]._id;
        const [salesRes, forecastRes] = await Promise.allSettled([
          api.get(`/api/sales/${topId}`),
          api.get(`/api/forecast/${topId}?period=30`),
        ]);

        const salesData = salesRes.status === 'fulfilled' ? salesRes.value.data.sales || [] : [];
        const forecastData = forecastRes.status === 'fulfilled' ? forecastRes.value.data.forecast?.forecastedData || [] : [];

        // Aggregate sales to weekly for cleaner chart
        const weeklyMap = {};
        salesData.forEach((s) => {
          const date = parseISO(s.date.split('T')[0]);
          const weekKey = format(date, 'MMM dd');
          if (!weeklyMap[weekKey]) weeklyMap[weekKey] = { week: weekKey, actual: 0, count: 0 };
          weeklyMap[weekKey].actual += s.unitsSold;
          weeklyMap[weekKey].count += 1;
        });

        const combined = Object.values(weeklyMap)
          .slice(-20)
          .map((w) => ({ ...w, actual: Math.round(w.actual / w.count) }));

        // Add forecast points
        const forecastFormatted = forecastData.slice(0, 10).map((f) => ({
          week: format(parseISO(f.ds), 'MMM dd'),
          forecast: Math.round(f.yhat),
        }));

        setChartData([...combined, ...forecastFormatted]);

        // Calculate avg accuracy
        const forecasts = await Promise.allSettled(
          prodRes.data.products.slice(0, 6).map((p) =>
            api.get(`/api/forecast/${p._id}?period=30`)
          )
        );
        const accuracies = forecasts
          .filter((r) => r.status === 'fulfilled' && r.value.data.forecast?.accuracy)
          .map((r) => r.value.data.forecast.accuracy);
        if (accuracies.length > 0) {
          setAvgAccuracy(Math.round(accuracies.reduce((a, b) => a + b, 0) / accuracies.length));
        }
      }
    } catch (err) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const summaryCards = [
    {
      label: 'Total Products',
      value: products.length,
      icon: Package,
      color: '#3b82f6',
      bg: 'rgba(59,130,246,0.1)',
      change: '+2 this month',
      up: true,
    },
    {
      label: 'Low Stock Alerts',
      value: alerts.length,
      icon: AlertTriangle,
      color: '#f87171',
      bg: 'rgba(248,113,113,0.1)',
      change: alerts.length > 0 ? 'Action needed' : 'All stocked',
      up: false,
    },
    {
      label: 'Top Selling',
      value: topProduct?.productName?.split(' ').slice(0, 2).join(' ') || 'N/A',
      icon: TrendingUp,
      color: '#34d399',
      bg: 'rgba(52,211,153,0.1)',
      change: topProduct ? `${topProduct.totalUnits?.toLocaleString()} units` : '',
      up: true,
      small: true,
    },
    {
      label: 'Forecast Accuracy',
      value: avgAccuracy !== null ? `${avgAccuracy}%` : 'N/A',
      icon: Target,
      color: '#a78bfa',
      bg: 'rgba(167,139,250,0.1)',
      change: 'Prophet ML model',
      up: true,
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          >
            <Cpu size={40} className="text-blue-400 mx-auto mb-3" />
          </motion.div>
          <p className="text-gray-400">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((card, i) => (
          <motion.div
            key={card.label}
            custom={i}
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            className="card p-5 cursor-default"
          >
            <div className="flex items-start justify-between mb-4">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center"
                style={{ background: card.bg }}
              >
                <card.icon size={20} style={{ color: card.color }} />
              </div>
              <div className="flex items-center gap-1 text-xs" style={{ color: card.up ? '#34d399' : '#f87171' }}>
                {card.up ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
              </div>
            </div>
            <div className={`font-bold text-white mb-1 ${card.small ? 'text-lg' : 'text-3xl'}`}>
              {card.value}
            </div>
            <div className="text-gray-400 text-sm">{card.label}</div>
            <div className="text-xs mt-1" style={{ color: card.color, opacity: 0.7 }}>
              {card.change}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Main Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="lg:col-span-2 chart-container"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-white font-semibold">Sales vs Forecast</h3>
              <p className="text-gray-500 text-xs mt-0.5">
                {topProduct?.productName || 'Top Product'} — Last 20 weeks + 30-day forecast
              </p>
            </div>
            <button onClick={fetchData} className="p-2 rounded-lg text-gray-400 hover:text-blue-400 transition-colors hover:bg-white/5">
              <RefreshCw size={16} />
            </button>
          </div>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <defs>
                  <linearGradient id="actualGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="forecastGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#a78bfa" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#a78bfa" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="week" tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12, color: '#9ca3af' }} />
                <Area type="monotone" dataKey="actual" name="Actual Sales" stroke="#3b82f6" strokeWidth={2} fill="url(#actualGrad)" dot={false} />
                <Area type="monotone" dataKey="forecast" name="Forecasted" stroke="#a78bfa" strokeWidth={2} fill="url(#forecastGrad)" dot={false} strokeDasharray="5 4" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-500 text-sm">
              No forecast data yet. Generate a forecast from the Forecast page.
            </div>
          )}
        </motion.div>

        {/* Top Products */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="chart-container"
        >
          <h3 className="text-white font-semibold mb-4">Top Products by Sales</h3>
          {summary.length === 0 ? (
            <p className="text-gray-500 text-sm">No data available</p>
          ) : (
            <div className="space-y-3">
              {summary.slice(0, 6).map((item, i) => {
                const maxUnits = summary[0]?.totalUnits || 1;
                const pct = Math.round((item.totalUnits / maxUnits) * 100);
                const colors = ['#3b82f6', '#a78bfa', '#34d399', '#fbbf24', '#f87171', '#60a5fa'];
                return (
                  <motion.div
                    key={item._id}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.7 + i * 0.07 }}
                  >
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-gray-300 truncate max-w-[60%]">{item.productName}</span>
                      <span className="text-gray-500">{item.totalUnits?.toLocaleString()}</span>
                    </div>
                    <div className="h-1.5 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }}>
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ delay: 0.8 + i * 0.07, duration: 0.6 }}
                        className="h-full rounded-full"
                        style={{ background: colors[i % colors.length] }}
                      />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}

          {/* Low stock quick view */}
          {alerts.length > 0 && (
            <div className="mt-6">
              <h4 className="text-gray-400 text-xs font-semibold uppercase tracking-wider mb-3">⚠ Low Stock</h4>
              {alerts.slice(0, 3).map((a) => (
                <div key={a.productId} className="flex items-center gap-2 mb-2">
                  <div className="w-1.5 h-1.5 rounded-full pulse-dot" style={{ background: a.severity === 'critical' ? '#f87171' : '#fbbf24' }} />
                  <span className="text-xs text-gray-400 truncate flex-1">{a.productName}</span>
                  <span className="text-xs font-semibold" style={{ color: a.severity === 'critical' ? '#f87171' : '#fbbf24' }}>
                    -{a.shortage}
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      {/* Category grid */}
      {summary.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="chart-container"
        >
          <h3 className="text-white font-semibold mb-4">Product Performance Overview</h3>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Total Units Sold</th>
                  <th>Avg Daily Sales</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {summary.map((item) => {
                  const alert = alerts.find((a) => a.productId.toString() === item._id.toString());
                  return (
                    <tr key={item._id}>
                      <td className="text-white font-medium">{item.productName}</td>
                      <td>
                        <span className="badge badge-blue">{item.category}</span>
                      </td>
                      <td className="font-semibold text-blue-400">{item.totalUnits?.toLocaleString()}</td>
                      <td className="text-gray-300">{item.avgDailySales}</td>
                      <td>
                        {alert ? (
                          <span className={`badge ${alert.severity === 'critical' ? 'badge-red' : 'badge-yellow'}`}>
                            {alert.severity === 'critical' ? '🔴 Critical' : '🟡 Low Stock'}
                          </span>
                        ) : (
                          <span className="badge badge-green">✓ Healthy</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}
    </div>
  );
}
