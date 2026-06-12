import React, { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { FileText, Download, RefreshCw, FileBarChart } from 'lucide-react';
import api from '../api/axiosConfig';
import toast from 'react-hot-toast';
import { format, parseISO } from 'date-fns';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const PERIODS = [30, 60, 90];

export default function Reports() {
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [period, setPeriod] = useState(30);
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/api/products').then((res) => {
      const prods = res.data.products || [];
      setProducts(prods);
      if (prods.length > 0) setSelectedProduct(prods[0]._id);
    });
  }, []);

  const loadForecast = useCallback(async () => {
    if (!selectedProduct) return;
    setLoading(true);
    try {
      const res = await api.get(`/api/forecast/${selectedProduct}?period=${period}`);
      setForecast(res.data.forecast);
    } catch {
      setForecast(null);
      toast.error('No forecast found. Generate one from the Forecast page first.');
    } finally {
      setLoading(false);
    }
  }, [selectedProduct, period]);

  useEffect(() => { loadForecast(); }, [loadForecast]);

  const selectedProductObj = products.find((p) => p._id === selectedProduct);

  // Download CSV
  const downloadCSV = () => {
    if (!forecast?.forecastedData?.length) { toast.error('No forecast data to export'); return; }

    const headers = ['Date', 'Forecasted Units (yhat)', 'Lower Bound (yhat_lower)', 'Upper Bound (yhat_upper)'];
    const rows = forecast.forecastedData.map((f) => [
      f.ds,
      Math.round(f.yhat),
      Math.round(f.yhat_lower),
      Math.round(f.yhat_upper),
    ]);

    const csvContent = [
      `# StockSense Forecast Report`,
      `# Product: ${selectedProductObj?.name || 'Unknown'}`,
      `# Category: ${selectedProductObj?.category || ''}`,
      `# Period: ${period} days`,
      `# Generated: ${format(new Date(), 'yyyy-MM-dd HH:mm')}`,
      `# Accuracy: ${forecast.accuracy || 'N/A'}%`,
      '',
      headers.join(','),
      ...rows.map((r) => r.join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `stocksense_forecast_${selectedProductObj?.name?.replace(/ /g, '_')}_${period}d_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
    toast.success('CSV downloaded!');
  };

  // Download PDF
  const downloadPDF = () => {
    if (!forecast?.forecastedData?.length) { toast.error('No forecast data to export'); return; }

    const doc = new jsPDF();
    const productName = selectedProductObj?.name || 'Unknown';

    // Header
    doc.setFillColor(10, 15, 30);
    doc.rect(0, 0, 210, 40, 'F');
    doc.setTextColor(59, 130, 246);
    doc.setFontSize(22);
    doc.setFont(undefined, 'bold');
    doc.text('StockSense', 14, 20);
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.setFont(undefined, 'normal');
    doc.text('AI Demand Forecast Report', 14, 30);

    // Meta info
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(10);
    doc.text(`Product: ${productName}`, 14, 52);
    doc.text(`Category: ${selectedProductObj?.category || 'N/A'}`, 14, 60);
    doc.text(`Forecast Period: ${period} days`, 14, 68);
    doc.text(`Current Stock: ${selectedProductObj?.stock?.toLocaleString() || 'N/A'} units`, 14, 76);
    doc.text(`Model Accuracy: ${forecast.accuracy || 'N/A'}%`, 14, 84);
    doc.text(`Generated: ${format(new Date(), 'MMMM d, yyyy')}`, 14, 92);

    // Table
    const tableData = forecast.forecastedData.map((f) => [
      f.ds,
      Math.round(f.yhat).toString(),
      Math.round(f.yhat_lower).toString(),
      Math.round(f.yhat_upper).toString(),
    ]);

    autoTable(doc, {
      startY: 100,
      head: [['Date', 'Forecasted (yhat)', 'Lower Bound', 'Upper Bound']],
      body: tableData,
      theme: 'striped',
      headStyles: { fillColor: [59, 130, 246], textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [245, 247, 250] },
      styles: { fontSize: 9, cellPadding: 4 },
    });

    // Footer
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(`StockSense AI Forecasting — Powered by Facebook Prophet | Page ${i} of ${pageCount}`, 14, doc.internal.pageSize.height - 8);
    }

    doc.save(`stocksense_forecast_${productName.replace(/ /g, '_')}_${period}d.pdf`);
    toast.success('PDF downloaded!');
  };

  const totalForecasted = forecast?.forecastedData?.reduce((s, f) => s + f.yhat, 0) || 0;
  const avgDaily = forecast?.forecastedData?.length ? totalForecasted / forecast.forecastedData.length : 0;

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Forecast Reports</h2>
          <p className="text-gray-500 text-sm mt-0.5">Download detailed forecasts as CSV or PDF</p>
        </div>
      </div>

      {/* Controls */}
      <div className="card p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-end">
        <div className="flex-1">
          <label className="label">Product</label>
          <select value={selectedProduct} onChange={(e) => setSelectedProduct(e.target.value)} className="input-field select">
            {products.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Period</label>
          <select value={period} onChange={(e) => setPeriod(Number(e.target.value))} className="input-field select">
            {PERIODS.map((p) => <option key={p} value={p}>{p} Days</option>)}
          </select>
        </div>
        <button onClick={loadForecast} disabled={loading} className="btn-secondary">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Load
        </button>
      </div>

      {/* Export buttons */}
      <div className="flex gap-3">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={downloadCSV}
          disabled={!forecast}
          className="btn-secondary"
        >
          <Download size={15} /> Download CSV
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={downloadPDF}
          disabled={!forecast}
          className="btn-primary"
        >
          <FileText size={15} /> Download PDF
        </motion.button>
      </div>

      {/* Report summary */}
      {forecast && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Total Forecasted', value: Math.round(totalForecasted).toLocaleString() + ' units' },
              { label: 'Avg Daily Demand', value: Math.round(avgDaily) + ' units/day' },
              { label: 'Model Accuracy', value: forecast.accuracy ? `${forecast.accuracy}%` : 'N/A' },
              { label: 'Data Points', value: forecast.forecastedData?.length || 0 },
            ].map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07 }}
                className="card p-4"
              >
                <p className="text-gray-500 text-xs mb-1">{s.label}</p>
                <p className="text-white font-bold">{s.value}</p>
              </motion.div>
            ))}
          </div>

          {/* Data table */}
          <div className="card overflow-hidden">
            <div className="p-4 border-b" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
              <h3 className="text-white font-semibold flex items-center gap-2">
                <FileBarChart size={16} className="text-blue-400" />
                Forecast Data — {selectedProductObj?.name} ({period} days)
              </h3>
            </div>
            <div className="overflow-x-auto max-h-96">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Date</th>
                    <th>Forecasted (yhat)</th>
                    <th>Lower Bound</th>
                    <th>Upper Bound</th>
                    <th>Range</th>
                  </tr>
                </thead>
                <tbody>
                  {forecast.forecastedData?.map((f, i) => (
                    <motion.tr
                      key={f.ds}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.01 }}
                    >
                      <td className="text-gray-600">{i + 1}</td>
                      <td className="text-gray-300 font-medium">{f.ds}</td>
                      <td className="text-blue-400 font-semibold">{Math.round(f.yhat)}</td>
                      <td className="text-green-400">{Math.round(f.yhat_lower)}</td>
                      <td className="text-purple-400">{Math.round(f.yhat_upper)}</td>
                      <td className="text-gray-500">
                        {Math.round(f.yhat_upper - f.yhat_lower)}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </motion.div>
      )}

      {!forecast && !loading && (
        <div className="text-center py-16 text-gray-500">
          <FileBarChart size={48} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">No forecast data found</p>
          <p className="text-sm mt-1">Go to the Forecast page and generate a forecast first</p>
        </div>
      )}
    </div>
  );
}
