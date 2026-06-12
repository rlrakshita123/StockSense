import React, { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, Edit2, Trash2, Package, X, Filter } from 'lucide-react';
import api from '../api/axiosConfig';
import toast from 'react-hot-toast';

const CATEGORIES = ['Electronics', 'Clothing', 'Footwear', 'Accessories', 'Home & Kitchen', 'Sports'];

const categoryColors = {
  Electronics: '#3b82f6',
  Clothing: '#a78bfa',
  Footwear: '#34d399',
  Accessories: '#fbbf24',
  'Home & Kitchen': '#f87171',
  Sports: '#60a5fa',
};

const categoryIcons = {
  Electronics: '💻', Clothing: '👕', Footwear: '👟',
  Accessories: '👜', 'Home & Kitchen': '🍳', Sports: '🏋️',
};

const EMPTY_FORM = { name: '', category: 'Electronics', price: '', stock: '', description: '' };

function ProductModal({ product, onClose, onSave }) {
  const [form, setForm] = useState(product ? { ...product } : EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (product) {
        await api.put(`/api/products/${product._id}`, form);
        toast.success('Product updated!');
      } else {
        await api.post('/api/products', form);
        toast.success('Product created!');
      }
      onSave();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-md mx-4 rounded-2xl p-6"
        style={{ background: '#1a2234', border: '1px solid rgba(255,255,255,0.1)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-white font-semibold text-lg">
            {product ? 'Edit Product' : 'Add New Product'}
          </h3>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Product Name</label>
            <input type="text" name="name" value={form.name} onChange={handleChange}
              placeholder="e.g. Wireless Earbuds Pro" className="input-field" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Category</label>
              <select name="category" value={form.category} onChange={handleChange} className="input-field select">
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Price (₹)</label>
              <input type="number" name="price" value={form.price} onChange={handleChange}
                placeholder="0.00" min="0" step="0.01" className="input-field" required />
            </div>
          </div>
          <div>
            <label className="label">Current Stock (units)</label>
            <input type="number" name="stock" value={form.stock} onChange={handleChange}
              placeholder="0" min="0" className="input-field" required />
          </div>
          <div>
            <label className="label">Description (optional)</label>
            <textarea name="description" value={form.description} onChange={handleChange}
              placeholder="Brief product description..." rows={3}
              className="input-field resize-none" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
              {saving ? <><div className="spinner" />Saving...</> : product ? 'Update Product' : 'Add Product'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

export default function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [modal, setModal] = useState(null); // null | 'add' | product obj
  const [deleting, setDeleting] = useState(null);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (categoryFilter) params.category = categoryFilter;
      if (search) params.search = search;
      const res = await api.get('/api/products', { params });
      setProducts(res.data.products || []);
    } catch {
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}"?`)) return;
    setDeleting(product._id);
    try {
      await api.delete(`/api/products/${product._id}`);
      toast.success('Product deleted');
      fetchProducts();
    } catch {
      toast.error('Failed to delete');
    } finally {
      setDeleting(null);
    }
  };

  const closeModal = () => { setModal(null); fetchProducts(); };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Products</h2>
          <p className="text-gray-500 text-sm mt-0.5">{products.length} products in inventory</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => setModal('add')}
          className="btn-primary"
        >
          <Plus size={16} /> Add Product
        </motion.button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            type="text" value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products..."
            className="input-field pl-9"
          />
        </div>
        <div className="relative">
          <Filter size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="input-field pl-9 select sm:w-44"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      {/* Products Grid */}
      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="spinner" style={{ width: 32, height: 32 }} />
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <Package size={48} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">No products found</p>
          <p className="text-sm mt-1">Try adjusting your filters or add a new product</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map((product, i) => (
            <motion.div
              key={product._id}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              whileHover={{ y: -4, scale: 1.01 }}
              className="card p-5 cursor-default relative overflow-hidden"
            >
              {/* Category color accent */}
              <div
                className="absolute top-0 left-0 right-0 h-0.5"
                style={{ background: categoryColors[product.category] || '#3b82f6' }}
              />

              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl">{categoryIcons[product.category] || '📦'}</span>
                  <div>
                    <p className="text-white font-semibold text-sm leading-tight">{product.name}</p>
                    <span
                      className="text-xs px-2 py-0.5 rounded-full font-medium"
                      style={{
                        background: `${categoryColors[product.category]}18`,
                        color: categoryColors[product.category],
                        border: `1px solid ${categoryColors[product.category]}30`,
                      }}
                    >
                      {product.category}
                    </span>
                  </div>
                </div>
              </div>

              {product.description && (
                <p className="text-gray-500 text-xs mb-3 line-clamp-2">{product.description}</p>
              )}

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)' }}>
                  <p className="text-gray-500 text-xs">Price</p>
                  <p className="text-white font-bold text-lg">₹{product.price?.toLocaleString()}</p>
                </div>
                <div
                  className="p-3 rounded-xl"
                  style={{
                    background: product.stock < 500 ? 'rgba(248,113,113,0.08)' : 'rgba(52,211,153,0.08)',
                  }}
                >
                  <p className="text-gray-500 text-xs">In Stock</p>
                  <p
                    className="font-bold text-lg"
                    style={{ color: product.stock < 500 ? '#f87171' : '#34d399' }}
                  >
                    {product.stock?.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setModal(product)}
                  className="btn-secondary flex-1 text-xs py-2 justify-center"
                >
                  <Edit2 size={13} /> Edit
                </button>
                <button
                  onClick={() => handleDelete(product)}
                  disabled={deleting === product._id}
                  className="btn-danger text-xs py-2 px-3"
                >
                  {deleting === product._id ? <div className="spinner" style={{ width: 14, height: 14 }} /> : <Trash2 size={13} />}
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Modal */}
      <AnimatePresence>
        {modal && (
          <ProductModal
            product={modal === 'add' ? null : modal}
            onClose={() => setModal(null)}
            onSave={closeModal}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
