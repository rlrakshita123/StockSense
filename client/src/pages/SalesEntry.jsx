import React, { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CalendarDays, Plus, Zap, CheckCircle, BarChart2 } from 'lucide-react';
import api from '../api/axiosConfig';
import toast from 'react-hot-toast';
import { format, subDays, parseISO } from 'date-fns';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="custom-tooltip">
        <p className="text-xs text-gray-400 mb-1">{label}</p>
        <p className="text-sm font-semibold text-blue-400">Units: {payload[0]?.value}</p>
      </div>
    );
  }
  return null;
};

export default function SalesEntry() {
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [units, setUnits] = useState('');
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [success, setSuccess] = useState(false);
  const [recentSales, setRecentSales] = useState([]);

  useEffect(() => {
    api.get('/api/products').then((res) => {
      const prods = res.data.products || [];
      setProducts(prods);
      if (prods.length > 0) setSelectedProduct(prods[0]._id);
    });
  }, []);

  const fetchRecentSales = useCallback(async () => {
    if (!selectedProduct) return;
    try {
      const res = await api.get(`/api/sales/${selectedProduct}`, {
        params: { limit: 30 },
      });
      const sales = (res.data.sales || []).map((s) => ({
        date: format(parseISO(s.date.split('T')[0]), 'MMM dd'),
        units: s.unitsSold,
      }));
      setRecentSales(sales);
    } catch {}
  }, [selectedProduct]);

  useEffect(() => { fetchRecentSales(); }, [fetchRecentSales]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProduct || !date || !units) {
      toast.error('Please fill all fields');
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/sales/add', {
        productId: selectedProduct,
        date,
        unitsSold: Number(units),
      });
      setSuccess(true);
      setUnits('');
      toast.success('Sales entry saved!');
      fetchRecentSales();
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleGenerate = async () => {
    if (!selectedProduct) { toast.error('Select a product first'); return; }
    setGenerating(true);
    try {
      // Generate 30 days of dummy data ending yesterday
      const salesData = [];
      for (let i = 29; i >= 0; i--) {
        const d = subDays(new Date(), i + 1);
        const dow = d.getDay();
        const base = 15 + Math.floor(Math.random() * 20);
        const weekendBoost = dow === 0 || dow === 6 ? 1.4 : 1;
        salesData.push({
          date: format(d, 'yyyy-MM-dd'),
          unitsSold: Math.round(base * weekendBoost * (0.8 + Math.random() * 0.4)),
        });
      }
      await api.post('/api/sales/bulk', { productId: selectedProduct, salesData });
      toast.success(`Generated ${salesData.length} days of sales data!`);
      fetchRecentSales();
    } catch (err) {
      toast.error('Failed to generate data');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">Sales Entry</h2>
        <p className="text-gray-500 text-sm mt-0.5">Enter or auto-generate historical sales data</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Entry Form */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="card p-6"
        >
          <h3 className="text-white font-semibold mb-5 flex items-center gap-2">
            <Plus size={18} className="text-blue-400" /> Manual Entry
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Select Product</label>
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

            <div>
              <label className="label flex items-center gap-2">
                <CalendarDays size={14} /> Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input-field"
                max={format(new Date(), 'yyyy-MM-dd')}
                required
              />
            </div>

            <div>
              <label className="label">Units Sold</label>
              <input
                type="number"
                value={units}
                onChange={(e) => setUnits(e.target.value)}
                placeholder="e.g. 42"
                min="0"
                className="input-field"
                required
              />
            </div>

            <div className="flex gap-3 pt-1">
              <motion.button
                type="submit"
                disabled={saving}
                whileHover={{ scale: saving ? 1 : 1.02 }}
                whileTap={{ scale: saving ? 1 : 0.98 }}
                className="btn-primary flex-1 justify-center"
              >
                {saving ? <><div className="spinner" />Saving...</> : <><Plus size={15} />Save Entry</>}
              </motion.button>
            </div>

            <AnimatePresence>
              {success && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex items-center gap-2 p-3 rounded-xl text-sm"
                  style={{ background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.2)', color: '#34d399' }}
                >
                  <CheckCircle size={16} />
                  Sales entry saved successfully!
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </motion.div>

        {/* Auto-generate */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="card p-6"
        >
          <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
            <Zap size={18} className="text-yellow-400" /> Auto-Generate Demo Data
          </h3>
          <p className="text-gray-400 text-sm mb-6 leading-relaxed">
            Generate 30 days of realistic dummy sales data for the selected product with weekend spikes and natural variation.
          </p>

          <div className="p-4 rounded-xl mb-5 space-y-2" style={{ background: 'rgba(251,191,36,0.06)', border: '1px solid rgba(251,191,36,0.15)' }}>
            <p className="text-yellow-400 text-xs font-semibold">Data includes:</p>
            {['Weekend sales boost (1.4×)', 'Random noise (±20%)', 'Weekday base pattern'].map((t) => (
              <p key={t} className="text-gray-400 text-xs flex items-center gap-1.5">
                <span className="text-yellow-400">✓</span> {t}
              </p>
            ))}
          </div>

          <motion.button
            onClick={handleGenerate}
            disabled={generating || !selectedProduct}
            whileHover={{ scale: generating ? 1 : 1.02 }}
            whileTap={{ scale: generating ? 1 : 0.98 }}
            className="w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2"
            style={{
              background: generating ? 'rgba(251,191,36,0.3)' : 'linear-gradient(135deg, #fbbf24, #f59e0b)',
              color: generating ? '#d97706' : '#111',
              cursor: generating ? 'not-allowed' : 'pointer',
            }}
          >
            {generating ? (
              <><div className="spinner" style={{ borderColor: '#d97706', borderTopColor: '#111' }} />Generating...</>
            ) : (
              <><Zap size={15} />Generate 30 Days of Data</>
            )}
          </motion.button>

          <p className="text-gray-600 text-xs mt-3 text-center">
            Note: Existing entries for the same dates will be updated.
          </p>
        </motion.div>
      </div>

      {/* Recent sales chart */}
      {recentSales.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="chart-container"
        >
          <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
            <BarChart2 size={18} className="text-blue-400" />
            Recent 30-Day Sales
          </h3>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={recentSales} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
              <defs>
                <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
              <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 10 }} axisLine={false} tickLine={false} interval={4} />
              <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="units" stroke="#3b82f6" strokeWidth={2} fill="url(#salesGrad)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>
      )}
    </div>
  );
}
