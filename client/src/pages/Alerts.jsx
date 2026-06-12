import React, { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Package, RefreshCw, ShoppingCart, TrendingUp, Zap } from 'lucide-react';
import api from '../api/axiosConfig';
import toast from 'react-hot-toast';

const severityConfig = {
  critical: {
    label: 'Critical',
    color: '#f87171',
    bg: 'rgba(248,113,113,0.08)',
    border: 'rgba(248,113,113,0.25)',
    pulse: '#f87171',
    icon: '🔴',
  },
  warning: {
    label: 'Low Stock',
    color: '#fbbf24',
    bg: 'rgba(251,191,36,0.08)',
    border: 'rgba(251,191,36,0.25)',
    pulse: '#fbbf24',
    icon: '🟡',
  },
};

function AlertCard({ alert, index }) {
  const cfg = severityConfig[alert.severity] || severityConfig.warning;
  const stockPct = Math.min(100, Math.round((alert.currentStock / alert.projectedDemand) * 100));

  return (
    <motion.div
      initial={{ opacity: 0, x: -30 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 30 }}
      transition={{ delay: index * 0.1, duration: 0.4 }}
      className="rounded-2xl p-5 relative overflow-hidden"
      style={{ background: cfg.bg, border: `1px solid ${cfg.border}` }}
    >
      {/* Severity pulse dot */}
      <div className="absolute top-4 right-4 flex items-center gap-1.5">
        <motion.div
          className="w-2.5 h-2.5 rounded-full"
          style={{ background: cfg.pulse }}
          animate={{ scale: [1, 1.4, 1], opacity: [1, 0.6, 1] }}
          transition={{ duration: 1.8, repeat: Infinity }}
        />
        <span className="text-xs font-semibold" style={{ color: cfg.color }}>
          {cfg.icon} {cfg.label}
        </span>
      </div>

      <div className="flex items-start gap-4">
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 text-xl"
          style={{ background: `${cfg.color}15` }}
        >
          📦
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-white font-semibold text-base leading-tight">{alert.productName}</h3>
          <span
            className="text-xs px-2 py-0.5 rounded-full"
            style={{ background: `${cfg.color}15`, color: cfg.color }}
          >
            {alert.category}
          </span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mt-4">
        {[
          { label: 'Current Stock', value: alert.currentStock?.toLocaleString(), color: cfg.color },
          { label: 'Predicted Demand', value: alert.projectedDemand?.toLocaleString(), color: '#60a5fa' },
          { label: 'Shortage', value: `-${alert.shortage?.toLocaleString()}`, color: '#f87171' },
        ].map((stat) => (
          <div key={stat.label} className="text-center p-2 rounded-xl" style={{ background: 'rgba(0,0,0,0.2)' }}>
            <p className="text-xs text-gray-500 mb-1">{stat.label}</p>
            <p className="font-bold text-sm" style={{ color: stat.color }}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Stock level bar */}
      <div className="mt-4">
        <div className="flex justify-between text-xs text-gray-500 mb-1">
          <span>Stock Coverage</span>
          <span>{stockPct}% of demand</span>
        </div>
        <div className="h-2 rounded-full" style={{ background: 'rgba(255,255,255,0.08)' }}>
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${stockPct}%` }}
            transition={{ delay: index * 0.1 + 0.3, duration: 0.6 }}
            className="h-full rounded-full"
            style={{ background: stockPct < 40 ? '#f87171' : stockPct < 70 ? '#fbbf24' : '#34d399' }}
          />
        </div>
      </div>

      {/* Reorder recommendation */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.1 + 0.4 }}
        className="mt-4 flex items-center justify-between p-3 rounded-xl"
        style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)' }}
      >
        <div className="flex items-center gap-2">
          <ShoppingCart size={15} className="text-blue-400" />
          <div>
            <p className="text-xs text-gray-400">Recommended Reorder</p>
            <p className="text-blue-400 font-bold text-sm">{alert.reorderQuantity?.toLocaleString()} units</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-400">Avg Daily Demand</p>
          <p className="text-white font-semibold text-sm">{alert.avgDailyDemand} units/day</p>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const fetchAlerts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/forecast/all/alerts');
      setAlerts(res.data.alerts || []);
    } catch {
      toast.error('Failed to load alerts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAlerts(); }, [fetchAlerts]);

  const filtered = filter === 'all' ? alerts : alerts.filter((a) => a.severity === filter);
  const critical = alerts.filter((a) => a.severity === 'critical').length;
  const warning = alerts.filter((a) => a.severity === 'warning').length;

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Alerts & Recommendations</h2>
          <p className="text-gray-500 text-sm mt-0.5">Products where predicted demand exceeds current stock</p>
        </div>
        <button onClick={fetchAlerts} disabled={loading} className="btn-secondary">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Summary banner */}
      {alerts.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap gap-3"
        >
          {critical > 0 && (
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl" style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.25)' }}>
              <motion.div className="w-2 h-2 rounded-full bg-red-400" animate={{ scale: [1, 1.4, 1] }} transition={{ duration: 1.5, repeat: Infinity }} />
              <span className="text-red-400 text-sm font-semibold">{critical} Critical Alert{critical > 1 ? 's' : ''}</span>
            </div>
          )}
          {warning > 0 && (
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl" style={{ background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.25)' }}>
              <motion.div className="w-2 h-2 rounded-full bg-yellow-400" animate={{ scale: [1, 1.4, 1] }} transition={{ duration: 1.5, repeat: Infinity, delay: 0.3 }} />
              <span className="text-yellow-400 text-sm font-semibold">{warning} Low Stock Warning{warning > 1 ? 's' : ''}</span>
            </div>
          )}
          {alerts.length === 0 && (
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl" style={{ background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.25)' }}>
              <span className="text-green-400 text-sm font-semibold">✓ All products adequately stocked</span>
            </div>
          )}
        </motion.div>
      )}

      {/* Filter tabs */}
      <div className="flex gap-2">
        {[
          { key: 'all', label: `All (${alerts.length})` },
          { key: 'critical', label: `Critical (${critical})` },
          { key: 'warning', label: `Warning (${warning})` },
        ].map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-all"
            style={filter === f.key ? {
              background: 'rgba(59,130,246,0.2)',
              color: '#60a5fa',
              border: '1px solid rgba(59,130,246,0.4)',
            } : {
              background: 'rgba(255,255,255,0.04)',
              color: '#6b7280',
              border: '1px solid rgba(255,255,255,0.06)',
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="spinner" style={{ width: 32, height: 32 }} />
        </div>
      ) : filtered.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-20"
        >
          {alerts.length === 0 ? (
            <>
              <div className="text-6xl mb-4">✅</div>
              <p className="text-white font-semibold text-lg">All Clear!</p>
              <p className="text-gray-500 text-sm mt-2">No stock alerts at this time. All products are adequately stocked.</p>
              <p className="text-gray-600 text-xs mt-3">Note: Alerts appear only after forecasts are generated.</p>
            </>
          ) : (
            <>
              <AlertTriangle size={48} className="mx-auto mb-3 text-gray-600" />
              <p className="text-gray-400">No {filter} alerts</p>
            </>
          )}
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <AnimatePresence>
            {filtered.map((alert, i) => (
              <AlertCard key={alert.productId} alert={alert} index={i} />
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Info box */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="p-4 rounded-xl text-sm"
        style={{ background: 'rgba(59,130,246,0.05)', border: '1px solid rgba(59,130,246,0.12)' }}
      >
        <p className="text-blue-400 font-semibold flex items-center gap-2 mb-1">
          <Zap size={14} /> How alerts work
        </p>
        <p className="text-gray-500 text-xs leading-relaxed">
          Alerts are generated when 30-day forecasted demand exceeds current stock levels.
          Reorder quantities include a 20% safety buffer. Critical = shortage &gt; 50% of stock, Warning = any shortage.
          Generate forecasts on the Forecast page to see alerts here.
        </p>
      </motion.div>
    </div>
  );
}
