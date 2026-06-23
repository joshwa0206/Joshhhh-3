/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  BarChart3, RefreshCw, ShoppingBag, Users, DollarSign, Package, 
  Plus, Edit2, Trash2, CheckCircle2, ChevronRight, Filter, AlertCircle, Bookmark, ShieldAlert, TrendingUp
} from 'lucide-react';
import { Product, Order, User, AnalyticsSummary, StatusHistoryEntry } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface AdminDashboardProps {
  token: string | null;
  onRefreshProducts: () => void;
  productsList: Product[];
}

export default function AdminDashboard({ token, onRefreshProducts, productsList }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'analytics' | 'products' | 'categories' | 'orders' | 'users'>('analytics');
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errMsg, setErrMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');

  // Form states
  const [showProductModal, setShowProductModal] = useState<boolean>(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [prodTitle, setProdTitle] = useState<string>('');
  const [prodDesc, setProdDesc] = useState<string>('');
  const [prodPrice, setProdPrice] = useState<number>(0);
  const [prodStock, setProdStock] = useState<number>(0);
  const [prodCategory, setProdCategory] = useState<string>('');
  const [prodImage, setProdImage] = useState<string>('');

  const [categoryName, setCategoryName] = useState<string>('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderStatusComment, setOrderStatusComment] = useState<string>('');

  useEffect(() => {
    fetchDashboardData();
  }, [activeTab]);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    setErrMsg('');
    const headers = { 'Authorization': `Bearer ${token}` };

    try {
      if (activeTab === 'analytics') {
        const res = await fetch('/api/analytics', { headers });
        if (res.ok) {
          const data = await res.json();
          setAnalytics(data);
        }
      } else if (activeTab === 'products') {
        onRefreshProducts();
      } else if (activeTab === 'categories') {
        const res = await fetch('/api/categories');
        const data = await res.json();
        setCategories(data);
      } else if (activeTab === 'orders') {
        const res = await fetch('/api/orders', { headers });
        if (res.ok) {
          const data = await res.json();
          setOrders(data);
        }
      } else if (activeTab === 'users') {
        const res = await fetch('/api/users', { headers });
        if (res.ok) {
          const data = await res.json();
          setUsers(data);
        }
      }
    } catch (err: any) {
      setErrMsg('Could not synchronize dashboard statistics: ' + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // --- Product CRUD Actions ---
  const handleOpenProductModal = (prod: Product | null = null) => {
    if (prod) {
      setEditingProduct(prod);
      setProdTitle(prod.title);
      setProdDesc(prod.description);
      setProdPrice(prod.price);
      setProdStock(prod.stock);
      setProdCategory(prod.category);
      setProdImage(prod.image);
    } else {
      setEditingProduct(null);
      setProdTitle('');
      setProdDesc('');
      setProdPrice(99);
      setProdStock(10);
      setProdCategory('Electronics');
      setProdImage('https://images.unsplash.com/photo-1542751371-adc38448a05e?w=600&auto=format&fit=crop&q=80');
    }
    setShowProductModal(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodTitle || !prodDesc || prodPrice <= 0 || !prodImage || !prodCategory || prodStock < 0) {
      setErrMsg('Please supply valid non-empty fields.');
      return;
    }

    const payload = {
      title: prodTitle,
      description: prodDesc,
      price: prodPrice,
      image: prodImage,
      category: prodCategory,
      stock: prodStock
    };

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };

    try {
      let res;
      if (editingProduct) {
        res = await fetch(`/api/products/${editingProduct.id}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify(payload)
        });
      } else {
        res = await fetch('/api/products', {
          method: 'POST',
          headers,
          body: JSON.stringify(payload)
        });
      }

      if (res.ok) {
        setSuccessMsg(editingProduct ? 'Product updated successfully.' : 'New product catalog entry appended.');
        setShowProductModal(false);
        onRefreshProducts();
        setTimeout(() => setSuccessMsg(''), 3000);
      } else {
        const data = await res.json();
        setErrMsg(data.error || 'Operation failed');
      }
    } catch (err: any) {
      setErrMsg(err.message);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!window.confirm('Delete this product catalog listing? Files and transactions will remain logged.')) return;
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setSuccessMsg('Product index was deleted successfully.');
        onRefreshProducts();
        setTimeout(() => setSuccessMsg(''), 3000);
      } else {
        const errorData = await res.json();
        setErrMsg(errorData.error || 'Could not delete product');
      }
    } catch (err: any) {
      setErrMsg(err.message);
    }
  };

  // --- Category management ---
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryName.trim()) return;
    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: categoryName.trim() })
      });
      if (res.ok) {
        setSuccessMsg('Category registry updated successfully.');
        setCategoryName('');
        fetchDashboardData();
        setTimeout(() => setSuccessMsg(''), 3000);
      } else {
        const data = await res.json();
        setErrMsg(data.error || 'Failed to record category');
      }
    } catch (err: any) {
      setErrMsg(err.message);
    }
  };

  const handleDeleteCategory = async (name: string) => {
    if (!window.confirm(`Delete the category "${name}"? Existing items will preserve original indexes.`)) return;
    try {
      const res = await fetch(`/api/categories/${encodeURIComponent(name)}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setSuccessMsg('Category registry successfully updated.');
        fetchDashboardData();
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch (err: any) {
      setErrMsg(err.message);
    }
  };

  // --- Order status update ---
  const handleUpdateOrderStatus = async (orderId: string, status: 'Shipped' | 'Delivered' | 'Cancelled') => {
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          status,
          comment: orderStatusComment.trim() || `Administrative supervisor marked dispatch status: ${status}`
        })
      });
      if (res.ok) {
        const updated = await res.json();
        setOrderStatusComment('');
        setSelectedOrder(updated);
        setSuccessMsg('Order tracking record successfully serialized.');
        fetchDashboardData();
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch (err: any) {
      setErrMsg('Error serializing status update: ' + err.message);
    }
  };

  // --- User management ---
  const handleToggleUserRole = async (user: User) => {
    const nextRole = user.role === 'admin' ? 'user' : 'admin';
    if (!window.confirm(`Invert authorization for ${user.username} to role "${nextRole}"?`)) return;

    try {
      const res = await fetch(`/api/users/${user.id}/role`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ role: nextRole })
      });
      if (res.ok) {
        setSuccessMsg(`User validation level converted to ${nextRole}.`);
        fetchDashboardData();
        setTimeout(() => setSuccessMsg(''), 3000);
      } else {
        const errData = await res.json();
        setErrMsg(errData.error || 'Permission modifier locked');
      }
    } catch (err: any) {
      setErrMsg(err.message);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm('Erase user identity ledger completely? All current transaction connections will expire.')) return;
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setSuccessMsg('Identities ledger database successfully synchronized.');
        fetchDashboardData();
        setTimeout(() => setSuccessMsg(''), 3000);
      } else {
        const errData = await res.json();
        setErrMsg(errData.error || 'Access modifier locked');
      }
    } catch (err: any) {
      setErrMsg(err.message);
    }
  };

  return (
    <div className="space-y-8" id="admin_dashboard_base_layout">
      {/* Admin Title Banner */}
      <div className="bg-slate-900 rounded-3xl p-8 text-white relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(99,102,241,0.15),transparent_50%)]"></div>
        
        <div className="space-y-1 relative z-10">
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-full border border-indigo-500/20">
              Operational Access Checked
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">Supervisor Command Dashboard</h2>
          <p className="text-xs text-slate-400">Manage real-time catalog stock index, process shipments, audit profiles, and examine ledger trends.</p>
        </div>

        <button 
          onClick={fetchDashboardData}
          className="flex items-center gap-2 bg-white/10 hover:bg-white/15 px-4 py-2.5 rounded-xl border border-white/10 text-xs font-medium cursor-pointer transition-all self-start md:self-auto z-10"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          Force Sync Database
        </button>
      </div>

      {/* Errors and alerts toast notifications */}
      <AnimatePresence>
        {errMsg && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="bg-rose-50 border border-rose-200 text-rose-700 p-4 rounded-xl text-xs flex items-center gap-3">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{errMsg}</span>
          </motion.div>
        )}
        {successMsg && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="bg-emerald-50 border border-emerald-200 text-emerald-700 p-4 rounded-xl text-xs flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
            <span>{successMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Primary Dashboard Navigation Rail */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-2 overflow-x-auto">
        {[
          { id: 'analytics', label: 'E-Commerce Analytics', icon: BarChart3 },
          { id: 'products', label: 'Inventory & Products', icon: Package },
          { id: 'categories', label: 'Item Categories', icon: Bookmark },
          { id: 'orders', label: 'Customer Checkout Orders', icon: ShoppingBag },
          { id: 'users', label: 'Staff & User Profiles', icon: Users }
        ].map(tab => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as any);
                setErrMsg('');
              }}
              className={`flex items-center gap-2.5 px-5 py-3 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer transition-all border ${
                isSelected 
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-100' 
                  : 'bg-white text-slate-600 border-slate-100 hover:border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Tab Panels */}
      <div>
        {activeTab === 'analytics' && analytics && (
          <div className="space-y-8" id="tab_analytics">
            {/* KPI statistics cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { label: 'Cumulative Revenue', value: `$${analytics.totalRevenue.toLocaleString()}`, change: '+18.4% last week', icon: DollarSign, color: 'text-emerald-600 bg-emerald-50 border-emerald-100' },
                { label: 'Settled Checkout Volume', value: analytics.totalOrders, change: '100% fulfill rate', icon: ShoppingBag, color: 'text-indigo-600 bg-indigo-50 border-indigo-100' },
                { label: 'Registered Clients', value: analytics.totalUsers, change: '2 default accounts', icon: Users, color: 'text-violet-600 bg-violet-50 border-violet-100' },
                { label: 'Average Order Value', value: `$${analytics.avgOrderValue}`, change: 'Robust basket density', icon: TrendingUp, color: 'text-amber-600 bg-amber-50 border-amber-100' }
              ].map((kpi, idx) => {
                const Icon = kpi.icon;
                return (
                  <div key={idx} className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs flex items-center justify-between">
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{kpi.label}</span>
                      <div className="text-2xl font-extrabold text-slate-800">{kpi.value}</div>
                      <span className="text-[10px] text-slate-400 block">{kpi.change}</span>
                    </div>
                    <div className={`p-3.5 rounded-2xl border ${kpi.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Custom SVG Data Visualization charts to guarantee ZERO ESM build crashes */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Revenue Trend Area Chart */}
              <div className="lg:col-span-8 bg-white border border-slate-100 rounded-2xl p-6 shadow-xs space-y-4">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">Operating Cumulative Performance</h3>
                  <p className="text-xs text-slate-400">Total checked-out purchase volume registered in trailing 7 calendar days.</p>
                </div>
                
                {analytics.recentSales.length > 0 ? (
                  <div className="relative pt-4">
                    {/* SVG Chart display */}
                    <svg className="w-full h-64" viewBox="0 0 500 200" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.25" />
                          <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>
                      {/* Grid lines */}
                      <line x1="0" y1="50" x2="500" y2="50" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
                      <line x1="0" y1="100" x2="500" y2="100" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
                      <line x1="0" y1="150" x2="500" y2="150" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
                      
                      {/* Generating coordinates dynamically based on 7 days values */}
                      {(() => {
                        const vals = analytics.recentSales.map(s => s.amount);
                        const maxVal = Math.max(...vals, 100);
                        const points = analytics.recentSales.map((s, idx) => {
                          const x = (idx / 6) * 480 + 10;
                          const y = 170 - (s.amount / maxVal) * 140;
                          return { x, y, val: s.amount, date: s.date };
                        });
                        
                        const pathD = `M ${points[0].x} ${points[0].y} ` + points.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ');
                        const fillD = `${pathD} L ${points[points.length-1].x} 180 L ${points[0].x} 180 Z`;

                        return (
                          <>
                            {/* Area shaded path */}
                            <path d={fillD} fill="url(#chartGradient)" />
                            {/* Accent line */}
                            <path d={pathD} fill="none" stroke="#4f46e5" strokeWidth="2.5" />
                            {/* Active Point marks with tooltips */}
                            {points.map((p, i) => (
                              <g key={i} className="group cursor-pointer">
                                <circle cx={p.x} cy={p.y} r="4" fill="#ffffff" stroke="#4f46e5" strokeWidth="2" />
                                <circle cx={p.x} cy={p.y} r="10" fill="transparent" />
                                {/* Inline micro-tooltip label */}
                                <g className="opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                                  <rect x={p.x - 30} y={p.y - 28} width="60" height="18" rx="4" fill="#0f172a" />
                                  <text x={p.x} y={p.y - 16} fill="#ffffff" fontSize="8" textAnchor="middle" fontWeight="bold">
                                    ${p.val}
                                  </text>
                                </g>
                              </g>
                            ))}
                          </>
                        );
                      })()}
                    </svg>

                    {/* X-Axis labels */}
                    <div className="flex justify-between text-[10px] font-bold text-slate-400 px-2 mt-2">
                      {analytics.recentSales.map((s, i) => (
                        <span key={i}>{s.date}</span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="h-48 flex items-center justify-center text-xs text-slate-400 italic">No checkout telemetry yet. Place orders to populate charts.</div>
                )}
              </div>

              {/* Category Volume sales Pie/Bar chart proportion */}
              <div className="lg:col-span-4 bg-white border border-slate-100 rounded-2xl p-6 shadow-xs flex flex-col gap-5">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">Product Vertical Share</h3>
                  <p className="text-xs text-slate-400">Total value split across primary item indices.</p>
                </div>

                {analytics.categoryDistribution.length > 0 ? (
                  <div className="flex-1 flex flex-col justify-center gap-5">
                    {/* Visual Bar scale share representation */}
                    <div className="space-y-3.5">
                      {(() => {
                        const total = analytics.categoryDistribution.reduce((acc, c) => acc + c.value, 0);
                        return analytics.categoryDistribution.map((cat, i) => {
                          const percentage = total > 0 ? Math.round((cat.value / total) * 100) : 0;
                          const bgColors = ['bg-indigo-500', 'bg-emerald-500', 'bg-purple-500', 'bg-amber-500', 'bg-pink-500'];
                          const indexColor = bgColors[i % bgColors.length];
                          return (
                            <div key={i} className="space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-medium text-slate-700">{cat.name}</span>
                                <span className="font-bold text-slate-500">${cat.value} ({percentage}%)</span>
                              </div>
                              <div className="h-2 w-full bg-slate-50 rounded-full overflow-hidden">
                                <div className={`h-full rounded-full ${indexColor}`} style={{ width: `${percentage}%` }}></div>
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-xs text-slate-400 italic">No categories computed.</div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab: Products List & Editing Form */}
        {activeTab === 'products' && (
          <div className="space-y-6" id="tab_products">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-800 text-sm">Product Catalog Assets ({productsList.length})</h3>
                <p className="text-xs text-slate-400">Update listings, configure prices, or append new products.</p>
              </div>
              <button
                onClick={() => handleOpenProductModal(null)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl cursor-pointer transition-all flex items-center gap-1.5 shadow-sm shadow-indigo-1 tracking-tight"
              >
                <Plus className="w-4 h-4" />
                Add Custom Product Listing
              </button>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                      <th className="p-4 pl-6">Product details</th>
                      <th className="p-4">Category</th>
                      <th className="p-4 text-right">Price</th>
                      <th className="p-4 text-center">Remaining Stock</th>
                      <th className="p-4 text-center">Action Options</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {productsList.map(prod => (
                      <tr key={prod.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-4 pl-6">
                          <div className="flex items-center gap-4">
                            <img src={prod.image} alt={prod.title} className="w-12 h-12 object-cover rounded-lg border border-slate-100" />
                            <div>
                              <div className="font-bold text-xs text-slate-800">{prod.title}</div>
                              <div className="text-[10px] text-slate-400 font-mono">ID: {prod.id}</div>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-lg">
                            {prod.category}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <span className="font-bold text-xs text-indigo-600">${prod.price}</span>
                        </td>
                        <td className="p-4 text-center">
                          <span className={`text-xs font-bold font-mono px-2 py-0.5 rounded-md ${
                            prod.stock === 0 
                              ? 'bg-rose-50 text-rose-600 border border-rose-100' 
                              : prod.stock <= 5 
                              ? 'bg-amber-50 text-amber-600 border border-amber-100 animate-pulse' 
                              : 'bg-emerald-50 text-emerald-600 border border-emerald-110'
                          }`}>
                            {prod.stock} units
                          </span>
                        </td>
                        <td className="p-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleOpenProductModal(prod)}
                              className="p-2 text-slate-600 hover:text-indigo-600 bg-slate-50 hover:bg-indigo-50 rounded-lg cursor-pointer transition-colors border border-slate-100"
                              title="Edit"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteProduct(prod.id)}
                              className="p-2 text-slate-600 hover:text-rose-600 bg-slate-50 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors border border-slate-100"
                              title="De-register product index"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab: Categories */}
        {activeTab === 'categories' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="tab_categories">
            {/* Left box: Add form */}
            <div className="lg:col-span-5 bg-white border border-slate-100 rounded-2xl p-6 shadow-xs self-start">
              <h3 className="font-bold text-slate-800 text-sm mb-1">New Category Registry</h3>
              <p className="text-xs text-slate-400 mb-4">Append custom divisions for automated indexing.</p>

              <form onSubmit={handleAddCategory} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Category Label</label>
                  <input
                    type="text"
                    value={categoryName}
                    onChange={(e) => setCategoryName(e.target.value)}
                    placeholder="e.g. Health, Accessories"
                    className="w-full text-xs font-semibold border border-slate-200 focus:border-indigo-500 rounded-xl p-3 focus:outline-hidden bg-slate-50/50"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs py-3 rounded-xl cursor-pointer transition-colors flex items-center justify-center gap-1 shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  Register Core Division
                </button>
              </form>
            </div>

            {/* Right box: Categories list */}
            <div className="lg:col-span-7 bg-white border border-slate-100 rounded-2xl p-6 shadow-xs">
              <h3 className="font-bold text-slate-800 text-sm mb-1">Active Catalogue Categories ({categories.length})</h3>
              <p className="text-xs text-slate-400 mb-6">Existing categorized routes available for public indexing.</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {categories.map((cat, i) => (
                  <div key={i} className="flex items-center justify-between p-4 bg-slate-50/50 rounded-xl border border-slate-100 hover:border-slate-200 transition-colors">
                    <span className="font-semibold text-xs text-slate-700">{cat}</span>
                    <button
                      onClick={() => handleDeleteCategory(cat)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 bg-white hover:bg-rose-50 border border-slate-100 rounded-lg cursor-pointer transition-colors"
                      title="De-register category from core database"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab: Customer checkout orders */}
        {activeTab === 'orders' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="tab_orders">
            {/* Left Column: Orders list index */}
            <div className="lg:col-span-6 bg-white border border-slate-100 rounded-2xl p-6 shadow-xs flex flex-col gap-4">
              <div>
                <h3 className="font-bold text-slate-800 text-sm">Customer Orders Ledger ({orders.length})</h3>
                <p className="text-xs text-slate-400">Process shipping dispatches, audit client balances, and register order status records.</p>
              </div>

              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                {orders.length > 0 ? (
                  orders.map(order => {
                    const isSelected = selectedOrder?.id === order.id;
                    const statusColors = {
                      Pending: 'bg-amber-50 text-amber-600 border-amber-100',
                      Shipped: 'bg-indigo-50 text-indigo-100 text-indigo-700 border-indigo-200',
                      Delivered: 'bg-emerald-50 text-emerald-600 border-emerald-100',
                      Cancelled: 'bg-rose-50 text-rose-600 border-rose-100'
                    };
                    return (
                      <button
                        key={order.id}
                        onClick={() => setSelectedOrder(order)}
                        className={`w-full text-left p-4 rounded-xl border transition-all flex flex-col gap-3 ${
                          isSelected 
                            ? 'border-indigo-600 bg-indigo-50/20 shadow-xs' 
                            : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50/50'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="font-mono text-xs font-bold text-slate-700">{order.id}</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${statusColors[order.status]}`}>
                            {order.status}
                          </span>
                        </div>
                        
                        <div className="flex items-center justify-between text-xs w-full">
                          <div className="text-slate-500 font-medium">To: {order.customerInfo.username}</div>
                          <div className="font-mono font-bold text-indigo-600">${order.totalAmount}</div>
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-slate-400 w-full pt-1 border-t border-slate-100/50">
                          <span>{order.items.length} items logged</span>
                          <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="text-center py-12 text-xs text-slate-400 italic">No checkout operations logged.</div>
                )}
              </div>
            </div>

            {/* Right Column: Actively Selected Order processing Console */}
            <div className="lg:col-span-6">
              {selectedOrder ? (
                <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs flex flex-col gap-6">
                  {/* Ledger header */}
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-mono tracking-widest text-slate-400 block uppercase">Client Purchase Record</span>
                      <h4 className="font-mono text-sm font-bold text-slate-800">{selectedOrder.id}</h4>
                    </div>
                    <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                      selectedOrder.status === 'Delivered' ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-slate-50 text-slate-600'
                    }`}>
                      {selectedOrder.status}
                    </span>
                  </div>

                  {/* Billing Details */}
                  <div className="space-y-2 bg-slate-50 p-4 rounded-xl border border-slate-100">
                    <h5 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Shipping / Buyer Specifications</h5>
                    <div className="text-xs space-y-1 text-slate-600">
                      <div><strong className="text-slate-700">Account:</strong> {selectedOrder.customerInfo.username} ({selectedOrder.customerInfo.email})</div>
                      <div><strong className="text-slate-700">Delivery Address:</strong> {selectedOrder.customerInfo.address}</div>
                      <div><strong className="text-slate-700">Contact:</strong> {selectedOrder.customerInfo.phone}</div>
                      <div><strong className="text-slate-700">Payment:</strong> {selectedOrder.paymentMethod} • <span className={selectedOrder.paymentStatus === 'Paid' ? 'text-emerald-600 font-bold' : 'text-amber-600 font-bold'}>{selectedOrder.paymentStatus}</span></div>
                    </div>
                  </div>

                  {/* Itemized list */}
                  <div className="space-y-3">
                    <h5 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Itemized Checklist</h5>
                    <div className="space-y-2.5 max-h-[160px] overflow-y-auto pr-1">
                      {selectedOrder.items.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs py-2 border-b border-slate-50">
                          <div className="flex items-center gap-3">
                            <img src={item.image} alt={item.title} className="w-8 h-8 rounded-lg object-cover border border-slate-100" />
                            <div>
                              <div className="font-semibold text-slate-800">{item.title}</div>
                              <div className="text-[10px] text-slate-400">Qty: {item.quantity} × ${item.price}</div>
                            </div>
                          </div>
                          <span className="font-bold text-slate-655">${item.quantity * item.price}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-xs font-bold text-indigo-600 pt-2 border-t border-slate-100">
                      <span>Grand Total Billable</span>
                      <span className="text-sm font-extrabold font-mono">${selectedOrder.totalAmount}</span>
                    </div>
                  </div>

                  {/* Order Status history log timeline */}
                  <div className="space-y-3">
                    <h5 className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Tracking Event Log History</h5>
                    <div className="space-y-3.5 relative pl-3.5 before:absolute before:left-1 before:top-1 before:bottom-1 before:w-0.5 before:bg-slate-100">
                      {selectedOrder.statusHistory.map((hist: StatusHistoryEntry, idx: number) => (
                        <div key={idx} className="text-xs relative">
                          <span className="absolute -left-5 top-1 w-2 h-2 rounded-full bg-indigo-500 ring-2 ring-white"></span>
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-700">{hist.status}</span>
                            <span className="text-[10px] text-slate-400">{new Date(hist.timestamp).toLocaleString()}</span>
                          </div>
                          <p className="text-slate-500 italic mt-0.5">"{hist.comment}"</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Dispatch control console panel */}
                  {selectedOrder.status !== 'Delivered' && selectedOrder.status !== 'Cancelled' && (
                    <div className="border-t border-slate-100 pt-4 space-y-4">
                      <h5 className="text-[10px] font-bold uppercase tracking-wider text-indigo-500">Dispatch Processing Controller</h5>
                      
                      <div className="space-y-2">
                        <label className="block text-xs font-semibold text-slate-600">Administrative Status Memo Comment (Appended into ledger)</label>
                        <input
                          type="text"
                          value={orderStatusComment}
                          onChange={(e) => setOrderStatusComment(e.target.value)}
                          placeholder="e.g. Dispatched from main warehouse hub via Fedex."
                          className="w-full text-xs font-semibold border border-slate-200 p-3 rounded-xl focus:border-indigo-500 focus:outline-hidden"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {selectedOrder.status === 'Pending' && (
                          <button
                            onClick={() => handleUpdateOrderStatus(selectedOrder.id, 'Shipped')}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs py-2.5 rounded-xl cursor-pointer transition-colors"
                          >
                            Mark as Shipped
                          </button>
                        )}
                        <button
                          onClick={() => handleUpdateOrderStatus(selectedOrder.id, 'Delivered')}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs py-2.5 rounded-xl cursor-pointer transition-colors"
                        >
                          Mark as Delivered
                        </button>
                        <button
                          onClick={() => handleUpdateOrderStatus(selectedOrder.id, 'Cancelled')}
                          className="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-medium text-xs py-2.5 rounded-xl cursor-pointer transition-colors"
                        >
                          Cancel Order
                        </button>
                      </div>
                    </div>
                  )}

                </div>
              ) : (
                <div className="bg-slate-50 border border-dashed border-slate-200 h-full rounded-2xl flex flex-col items-center justify-center p-8 text-center text-slate-400 gap-1.5 py-24">
                  <ShoppingBag className="w-8 h-8 text-slate-300" />
                  <p className="text-xs font-semibold">Select checkout transaction record</p>
                  <p className="text-[10px] max-w-xs text-slate-400">Click any order in the sidebar panel to access dispatch details and logs controller.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab: Users lists */}
        {activeTab === 'users' && (
          <div className="space-y-6" id="tab_users">
            <div>
              <h3 className="font-bold text-slate-800 text-sm">System Client Identities ({users.length})</h3>
              <p className="text-xs text-slate-400">Update staff permissions configurations or purge outdated profile reference keys.</p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                      <th className="p-4 pl-6">Profile Identity details</th>
                      <th className="p-4">Authorization level</th>
                      <th className="p-4">Inception date</th>
                      <th className="p-4 text-center">Admin Controls</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {users.map(u => (
                      <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-4 pl-6">
                          <div>
                            <div className="font-bold text-xs text-slate-800">{u.username}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{u.email}</div>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className={`text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-md ${
                            u.role === 'admin' 
                              ? 'bg-rose-50 text-rose-600 border border-rose-100' 
                              : 'bg-indigo-50 text-indigo-600 border border-indigo-100'
                          }`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="p-4">
                          <span className="text-xs text-slate-500 font-mono">
                            {new Date(u.createdAt).toLocaleDateString()}
                          </span>
                        </td>
                        <td className="p-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleToggleUserRole(u)}
                              className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 hover:text-indigo-667 rounded-lg text-[10px] font-bold cursor-pointer transition-colors"
                              title="Flip administrator validations"
                            >
                              Toggle Role Permissions
                            </button>
                            <button
                              onClick={() => handleDeleteUser(u.id)}
                              className="p-1 px-2 hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200 rounded-lg text-[10px] cursor-pointer transition-colors"
                              title="Erase registry credentials record"
                            >
                              Delete User
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Product Add / Edit Dialog Modal */}
      <AnimatePresence>
        {showProductModal && (
          <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md" id="admin_product_form_backdrop">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl w-full max-w-lg p-6 md:p-8 shadow-2xl relative"
              id="admin_product_form_box"
            >
              <h3 className="font-extrabold text-slate-800 text-lg mb-1">
                {editingProduct ? 'Modify Catalogue Listing' : 'Add Custom Product Listing'}
              </h3>
              <p className="text-xs text-slate-400 mb-6">Set specific item details to align index tables safely.</p>

              <form onSubmit={handleSaveProduct} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Title Name</label>
                  <input
                    type="text"
                    required
                    value={prodTitle}
                    onChange={(e) => setProdTitle(e.target.value)}
                    placeholder="e.g. Acoustic Shield Pro"
                    className="w-full text-xs font-semibold border border-slate-200 p-3 rounded-xl focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Description Brief</label>
                  <textarea
                    required
                    rows={3}
                    value={prodDesc}
                    onChange={(e) => setProdDesc(e.target.value)}
                    placeholder="Provide pristine descriptive text..."
                    className="w-full text-xs font-semibold border border-slate-200 p-3 rounded-xl focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Price Amount ($)</label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={prodPrice}
                      onChange={(e) => setProdPrice(Number(e.target.value))}
                      className="w-full text-xs font-semibold border border-slate-200 p-3 rounded-xl focus:border-indigo-500 focus:outline-hidden"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Available Stock Units</label>
                    <input
                      type="number"
                      required
                      min={0}
                      value={prodStock}
                      onChange={(e) => setProdStock(Number(e.target.value))}
                      className="w-full text-xs font-semibold border border-slate-200 p-3 rounded-xl focus:border-indigo-500 focus:outline-hidden"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Target Category</label>
                    <select
                      value={prodCategory}
                      onChange={(e) => setProdCategory(e.target.value)}
                      className="w-full text-xs font-semibold border border-slate-200 p-3 rounded-xl focus:border-indigo-500 focus:outline-hidden"
                    >
                      <option value="Electronics">Electronics</option>
                      <option value="Office">Office</option>
                      <option value="Wearables">Wearables</option>
                      <option value="Lifestyle">Lifestyle</option>
                      <option value="Health">Health</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Asset Mock Image URL</label>
                    <input
                      type="text"
                      required
                      value={prodImage}
                      onChange={(e) => setProdImage(e.target.value)}
                      className="w-full text-xs font-semibold border border-slate-200 p-3 rounded-xl focus:outline-hidden text-ellipsis font-mono"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowProductModal(false)}
                    className="px-4 py-2.5 text-xs font-semibold border border-slate-100 hover:border-slate-200 text-slate-500 bg-slate-50 hover:bg-slate-100 rounded-xl cursor-pointer transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl cursor-pointer transition-all shadow-sm shadow-indigo-1"
                  >
                    Save Catalog Record
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
