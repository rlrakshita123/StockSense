import React from 'react';
import { motion } from 'framer-motion';
import { LogOut, User, Bell } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';

const pageTitles = {
  '/dashboard': 'Dashboard',
  '/products': 'Product Management',
  '/sales': 'Sales Entry',
  '/forecast': 'Demand Forecast',
  '/alerts': 'Alerts & Recommendations',
  '/reports': 'Reports',
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const title = pageTitles[location.pathname] || 'StockSense';

  return (
    <motion.header
      initial={{ y: -50, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="flex items-center justify-between px-6 py-4"
      style={{
        background: 'rgba(17, 24, 39, 0.8)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
        minHeight: 65,
      }}
    >
      <div>
        <h2 className="text-white font-semibold text-lg">{title}</h2>
        <p className="text-gray-500 text-xs">ShopSmart Retail Analytics</p>
      </div>

      <div className="flex items-center gap-3">
        {/* Notifications icon placeholder */}
        <button className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-all">
          <Bell size={18} />
        </button>

        {/* User info */}
        <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
          <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #3b82f6, #a78bfa)' }}>
            <User size={14} className="text-white" />
          </div>
          <div className="hidden sm:block">
            <p className="text-white text-sm font-medium leading-tight">{user?.name}</p>
            <p className="text-gray-500 text-xs capitalize">{user?.role}</p>
          </div>
        </div>

        {/* Logout */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleLogout}
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-gray-400 hover:text-red-400 transition-colors"
          style={{ background: 'rgba(248,113,113,0.06)', border: '1px solid rgba(248,113,113,0.1)' }}
        >
          <LogOut size={16} />
          <span className="hidden sm:inline">Logout</span>
        </motion.button>
      </div>
    </motion.header>
  );
}
