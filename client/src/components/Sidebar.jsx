import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Package,
  TrendingUp,
  BarChart3,
  Bell,
  FileText,
  Zap,
} from 'lucide-react';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/products', icon: Package, label: 'Products' },
  { to: '/sales', icon: TrendingUp, label: 'Sales Entry' },
  { to: '/forecast', icon: BarChart3, label: 'Forecast' },
  { to: '/alerts', icon: Bell, label: 'Alerts' },
  { to: '/reports', icon: FileText, label: 'Reports' },
];

export default function Sidebar() {
  const location = useLocation();

  return (
    <motion.aside
      initial={{ x: -260 }}
      animate={{ x: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="w-64 flex-shrink-0 flex flex-col"
      style={{
        background: 'linear-gradient(180deg, #111827 0%, #0f1929 100%)',
        borderRight: '1px solid rgba(255,255,255,0.05)',
      }}
    >
      {/* Logo */}
      <div className="p-6 flex items-center gap-3">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center glow-blue"
          style={{ background: 'linear-gradient(135deg, #3b82f6, #2563eb)' }}
        >
          <Zap size={18} className="text-white" />
        </div>
        <div>
          <h1 className="text-white font-bold text-lg leading-tight">StockSense</h1>
          <p className="text-xs text-gray-500">AI Forecasting</p>
        </div>
      </div>

      {/* Divider */}
      <div style={{ height: 1, background: 'rgba(255,255,255,0.05)', marginBottom: 8 }} />

      {/* Navigation */}
      <nav className="flex-1 px-3 py-2 space-y-1">
        {navItems.map(({ to, icon: Icon, label }, idx) => {
          const isActive = location.pathname === to;
          return (
            <motion.div
              key={to}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.05 + 0.2 }}
            >
              <NavLink
                to={to}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group ${
                  isActive
                    ? 'text-white'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
                style={isActive ? {
                  background: 'linear-gradient(135deg, rgba(59,130,246,0.2), rgba(167,139,250,0.08))',
                  borderLeft: '2px solid #3b82f6',
                } : {}}
              >
                <Icon
                  size={17}
                  className={`flex-shrink-0 transition-colors ${
                    isActive ? 'text-blue-400' : 'text-gray-500 group-hover:text-gray-300'
                  }`}
                />
                {label}
                {isActive && (
                  <motion.div
                    layoutId="sidebar-indicator"
                    className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-400"
                  />
                )}
              </NavLink>
            </motion.div>
          );
        })}
      </nav>

      {/* Bottom branding */}
      <div className="p-4 mx-3 mb-4 rounded-xl" style={{ background: 'rgba(59,130,246,0.06)', border: '1px solid rgba(59,130,246,0.12)' }}>
        <p className="text-xs text-gray-500 font-medium">Powered by</p>
        <p className="text-xs text-blue-400 font-semibold">Facebook Prophet ML</p>
        <div className="mt-2 flex gap-1">
          {[1,2,3,4,5].map(i => (
            <motion.div
              key={i}
              className="flex-1 rounded-sm"
              style={{ height: 3, background: '#3b82f6', opacity: 0.3 + i * 0.12 }}
              animate={{ scaleY: [1, 1.5 + i * 0.3, 1] }}
              transition={{ duration: 1.2, delay: i * 0.15, repeat: Infinity }}
            />
          ))}
        </div>
      </div>
    </motion.aside>
  );
}
