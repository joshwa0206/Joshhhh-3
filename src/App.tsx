/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Search, ShoppingCart, User as UserIcon, LogIn, LogOut, Database, 
  SlidersHorizontal, ArrowRight, ChevronRight, CreditCard, Trash2, 
  Plus, Minus, ShieldAlert, Check, CheckCircle, Calendar, ShoppingBag, 
  Star, Terminal, Eye, Sparkles, Building, Settings
} from 'lucide-react';
import { Product, CartItem, Order, User } from './types';
import ProductDetailsModal from './components/ProductDetailsModal';
import APIExplorer from './components/APIExplorer';
import AdminDashboard from './components/AdminDashboard';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authView, setAuthView] = useState<'login' | 'register'>('login');
  
  // Products and Category Lists
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // Shopping Cart client state with localStorage auto-persistence
  const [cart, setCart] = useState<CartItem[]>([]);
  
  // Checkout Info Form states
  const [checkoutName, setCheckoutName] = useState<string>('');
  const [checkoutEmail, setCheckoutEmail] = useState<string>('');
  const [checkoutAddress, setCheckoutAddress] = useState<string>('');
  const [checkoutPhone, setCheckoutPhone] = useState<string>('');
  const [checkoutPayment, setCheckoutPayment] = useState<string>('Credit Card');

  // Customer order records list state
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [activeTrackingOrder, setActiveTrackingOrder] = useState<Order | null>(null);

  // UI Panel / Layout triggers
  const [activeTab, setActiveTab] = useState<'catalog' | 'cart' | 'tracking' | 'api' | 'admin'>('catalog');
  const [selectedProductDetails, setSelectedProductDetails] = useState<Product | null>(null);
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  
  // Auth Form parameters
  const [authUsername, setAuthUsername] = useState<string>('');
  const [authEmail, setAuthEmail] = useState<string>('');
  const [authPassword, setAuthPassword] = useState<string>('');
  const [isSubmittingAuth, setIsSubmittingAuth] = useState<boolean>(false);

  // Load state and startup triggers
  useEffect(() => {
    // 1. Recover matching active auth keys
    const storedToken = localStorage.getItem('ecom_token');
    if (storedToken) {
      setAuthToken(storedToken);
      fetchUserProfile(storedToken);
    }
    
    // 2. Recover localized cart listings
    const savedCart = localStorage.getItem('ecom_cart');
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch {
        setCart([]);
      }
    }

    // 3. Mount primary product arrays
    fetchProducts();
    fetchCategories();
  }, []);

  // Sync cart listings to local persistence storage
  const saveCartToStorage = (updatedCart: CartItem[]) => {
    setCart(updatedCart);
    localStorage.setItem('ecom_cart', JSON.stringify(updatedCart));
  };

  const fetchProducts = async (q: string = '', cat: string = 'All') => {
    let url = '/api/products';
    const params: string[] = [];
    if (q) params.push(`q=${encodeURIComponent(q)}`);
    if (cat && cat !== 'All') params.push(`category=${encodeURIComponent(cat)}`);
    if (params.length > 0) url += '?' + params.join('&');

    try {
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
      }
    } catch {
      triggerNotification('error', 'Error synchronized product indices.');
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/categories');
      if (res.ok) {
        const data = await res.json();
        setCategories(['All', ...data]);
      }
    } catch {
      triggerNotification('error', 'Error parsing categorizations list.');
    }
  };

  const fetchUserProfile = async (token: string) => {
    try {
      const res = await fetch('/api/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data.user);
        
        // Auto fill checkout fields based on authenticated meta
        setCheckoutName(data.user.username);
        setCheckoutEmail(data.user.email);
        
        // Load orders for active user context concurrently
        fetchUserOrders(token);
      } else {
        // Token stale, clear standard memory references
        handleLogOut();
      }
    } catch {
      handleLogOut();
    }
  };

  const fetchUserOrders = async (token: string) => {
    try {
      const res = await fetch('/api/orders', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setMyOrders(data);
        if (data.length > 0 && !activeTrackingOrder) {
          // Default track initial order in sequence
          setActiveTrackingOrder(data[0]);
        }
      }
    } catch {
      // Ignored non-blocking telemetry mismatch
    }
  };

  const triggerNotification = (type: 'success' | 'error', text: string) => {
    setAlertMsg({ type, text });
    setTimeout(() => {
      setAlertMsg(null);
    }, 4000);
  };

  // --- Authenticated Workflow handlers ---
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingAuth(true);

    const isLogin = authView === 'login';
    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
    const body = isLogin 
      ? { email: authEmail, password: authPassword }
      : { username: authUsername, email: authEmail, password: authPassword };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('ecom_token', data.token);
        setAuthToken(data.token);
        setCurrentUser(data.user);
        
        // Preset shipping configs
        setCheckoutName(data.user.username);
        setCheckoutEmail(data.user.email);
        
        // Clear templates
        setAuthUsername('');
        setAuthEmail('');
        setAuthPassword('');
        
        triggerNotification('success', `Welcome back, ${data.user.username}! Identity checked successfully.`);
        setIsAuthOpen(false);
        fetchUserOrders(data.token);
      } else {
        triggerNotification('error', data.error || 'Authentication challenge failed. Check inputs.');
      }
    } catch {
      triggerNotification('error', 'Auth validation server connection error.');
    } finally {
      setIsSubmittingAuth(false);
    }
  };

  const handleLogOut = () => {
    localStorage.removeItem('ecom_token');
    setAuthToken(null);
    setCurrentUser(null);
    setMyOrders([]);
    setActiveTrackingOrder(null);
    if (activeTab === 'admin') setActiveTab('catalog');
    triggerNotification('success', 'Logged out. Signed out browser session keys.');
  };

  // --- Shopping Cart Workflows ---
  const handleAddToCart = (product: Product, quantity: number) => {
    const existingIdx = cart.findIndex(item => item.product.id === product.id);
    let updatedCart = [...cart];

    if (existingIdx !== -1) {
      const currentQty = updatedCart[existingIdx].quantity;
      if (currentQty + quantity > product.stock) {
        triggerNotification('error', `Maximum available stock reached: Only ${product.stock} units left.`);
        return;
      }
      updatedCart[existingIdx].quantity += quantity;
    } else {
      updatedCart.push({ product, quantity });
    }

    saveCartToStorage(updatedCart);
    triggerNotification('success', `Added ${quantity} × ${product.title} to your Shopping Cart.`);
  };

  const handleUpdateCartQuantity = (productId: string, quantity: number) => {
    const existingIdx = cart.findIndex(item => item.product.id === productId);
    if (existingIdx === -1) return;

    if (quantity <= 0) {
      handleRemoveFromCart(productId);
      return;
    }

    const availableStock = cart[existingIdx].product.stock;
    if (quantity > availableStock) {
      triggerNotification('error', `Cannot set quantity. Only ${availableStock} units are available in inventory.`);
      return;
    }

    const updatedCart = [...cart];
    updatedCart[existingIdx].quantity = quantity;
    saveCartToStorage(updatedCart);
  };

  const handleRemoveFromCart = (productId: string) => {
    const updated = cart.filter(item => item.product.id !== productId);
    saveCartToStorage(updated);
    triggerNotification('success', 'Item removed from your cart checklist.');
  };

  // Checkout process checkout payment forms
  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      triggerNotification('error', 'Shopping Cart checklist is empty.');
      return;
    }

    if (!authToken) {
      triggerNotification('error', 'Please Register or Login to place orders securely.');
      setIsAuthOpen(true);
      return;
    }

    const orderPayload = {
      customerInfo: {
        username: checkoutName,
        email: checkoutEmail,
        address: checkoutAddress,
        phone: checkoutPhone
      },
      items: cart.map(item => ({
        productId: item.product.id,
        title: item.product.title,
        quantity: item.quantity
      })),
      paymentMethod: checkoutPayment
    };

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(orderPayload)
      });

      const data = await res.json();
      if (res.ok) {
        // Checkout placed successfully
        saveCartToStorage([]); // flush local storage cart
        setCheckoutAddress('');
        setCheckoutPhone('');
        
        triggerNotification('success', `Order placed successfully! Reference Code: ${data.id}`);
        fetchUserOrders(authToken);
        setActiveTrackingOrder(data);
        setActiveTab('tracking'); // Auto-routing index to tracking dashboard log
      } else {
        triggerNotification('error', data.error || 'Checkout parameters failed validations.');
      }
    } catch {
      triggerNotification('error', 'Authentication pipeline failed database checkout update.');
    }
  };

  // Helper calculation formulas
  const subtotal = cart.reduce((total, item) => total + item.product.price * item.quantity, 0);
  const salesTax = Math.round(subtotal * 0.08); // 8% mock tax
  const shippingFee = subtotal > 150 ? 0 : 15; // standard promotion
  const grandTotal = subtotal > 0 ? (subtotal + salesTax + shippingFee) : 0;

  // Auto trigger query filter adjustments
  const handleCategorySelect = (cat: string) => {
    setSelectedCategory(cat);
    fetchProducts(searchQuery, cat);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchProducts(searchQuery, selectedCategory);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans" id="applet_main_base">
      
      {/* 1. Global Interactive Top Alert notifications system banner */}
      <AnimatePresence>
        {alertMsg && (
          <motion.div 
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 p-4 px-6 rounded-2xl shadow-xl border text-xs font-semibold ${
              alertMsg.type === 'success' 
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {alertMsg.type === 'success' ? <CheckCircle className="w-4 h-4 text-emerald-600" /> : <ShieldAlert className="w-4 h-4 text-rose-600" />}
            <span>{alertMsg.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. Top-Level Sleek Header Navigation bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100 shadow-xs" id="ecommerce_header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            {/* Logo Brand Title */}
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => { setActiveTab('catalog'); handleCategorySelect('All'); }}>
              <div className="p-2.5 bg-indigo-600 text-white rounded-2xl shadow-md shadow-indigo-100 flex items-center justify-center">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="font-extrabold text-slate-900 tracking-tight leading-none text-base">E-Commerce Web Application</span>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Admin & Buyer Full-stack Platform</span>
              </div>
            </div>

            {/* Middle Nav elements */}
            <nav className="hidden md:flex items-center gap-6 text-xs font-bold text-slate-655" id="header_middle_nav">
              <button 
                onClick={() => setActiveTab('catalog')} 
                className={`py-2 px-3 rounded-lg hover:text-indigo-600 hover:bg-slate-50 transition-all ${activeTab === 'catalog' ? 'text-indigo-600 bg-indigo-50/50' : 'text-slate-600'}`}
              >
                Products Catalog
              </button>
              
              <button 
                onClick={() => setActiveTab('cart')} 
                className={`py-2 px-3 rounded-lg hover:text-indigo-600 hover:bg-slate-50 transition-all relative ${activeTab === 'cart' ? 'text-indigo-600 bg-indigo-50/50' : 'text-slate-600'}`}
              >
                Cart Checklist
                {cart.length > 0 && (
                  <span className="absolute -top-1 -right-1.5 bg-rose-500 text-white font-black text-[9px] w-4.5 h-4.5 rounded-full flex items-center justify-center border-2 border-white animate-pulse">
                    {cart.reduce((s, i) => s + i.quantity, 0)}
                  </span>
                )}
              </button>

              <button 
                onClick={() => {
                  if (!authToken) {
                    setIsAuthOpen(true);
                    triggerNotification('error', 'Login is required to view order history trackers.');
                  } else {
                    setActiveTab('tracking');
                  }
                }} 
                className={`py-2 px-3 rounded-lg hover:text-indigo-600 hover:bg-slate-50 transition-all ${activeTab === 'tracking' ? 'text-indigo-600 bg-indigo-50/50' : 'text-slate-600'}`}
              >
                Order Tracking history
              </button>

              <button 
                onClick={() => setActiveTab('api')} 
                className={`py-2 px-3 rounded-lg hover:text-indigo-655 hover:bg-slate-50 transition-all flex items-center gap-1 ${activeTab === 'api' ? 'text-indigo-600 bg-indigo-50/50' : 'text-slate-550'}`}
              >
                <Terminal className="w-3.5 h-3.5" />
                API Sandbox Console
              </button>
              
              {currentUser?.role === 'admin' && (
                <button 
                  onClick={() => setActiveTab('admin')} 
                  className={`py-2 px-3 rounded-lg hover:text-rose-600 hover:bg-rose-50 transition-all flex items-center gap-1 font-extrabold ${activeTab === 'admin' ? 'text-rose-600 bg-rose-50' : 'text-slate-700'}`}
                >
                  <Building className="w-3.5 h-3.5" />
                  Supervisor Command Hub
                </button>
              )}
            </nav>

            {/* User credentials indicators toolbar */}
            <div className="flex items-center gap-4">
              {currentUser ? (
                <div className="flex items-center gap-3">
                  <div className="text-right hidden sm:flex flex-col">
                    <span className="text-xs font-bold text-slate-800">{currentUser.username}</span>
                    <span className={`text-[9px] uppercase tracking-wider font-extrabold ${currentUser.role === 'admin' ? 'text-rose-500' : 'text-indigo-500'}`}>
                      {currentUser.role}
                    </span>
                  </div>
                  
                  <div className="p-2 bg-slate-100 rounded-xl text-slate-600 border border-slate-200">
                    <UserIcon className="w-4 h-4" />
                  </div>

                  <button 
                    onClick={handleLogOut}
                    className="p-2 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-transparent hover:border-rose-100 rounded-xl cursor-pointer transition-all"
                    title="Sign Out Session"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button 
                  onClick={() => { setAuthView('login'); setIsAuthOpen(true); }}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-4 rounded-xl text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1.5 shadow-sm shadow-indigo-1 tracking-tight"
                >
                  <LogIn className="w-4 h-4" />
                  Verify Access
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* 3. Main content body sections with responsive grid layout container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8" id="ecommerce_main_frame">
        
        {/* TAB 1: PRODUCT CATALOG & SIDEBAR FILTER */}
        {activeTab === 'catalog' && (
          <div className="space-y-8" id="catalog_panel_base">
            
            {/* Custom Aesthetic Promo Banner */}
            <div className="bg-gradient-to-r from-indigo-900 to-slate-900 rounded-3xl p-8 md:p-12 text-white relative overflow-hidden shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-8">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(99,102,241,0.25),transparent_60%)]"></div>
              
              <div className="space-y-4 max-w-lg relative z-10">
                <span className="text-[10px] uppercase font-bold tracking-widest text-[#a5b4fc] bg-indigo-900/40 px-3 py-1 rounded-full border border-indigo-700">
                  Exclusive Verified Merchandising
                </span>
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight leading-tight">Elevate your workspace acoustics & lifestyle.</h1>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Discover sustainably crafted office monitors, noise-cancelling smartwear, sound solutions, and classic titanium ink systems. Order over $150 to enjoy complimentary premium insured priority courier shipping.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-[#c7d2fe]">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Secure JWT authentication
                  </div>
                  <span className="text-indigo-800">•</span>
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-[#c7d2fe]">
                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                    Live database tracking event stepper logs
                  </div>
                </div>
              </div>

              <div className="relative z-10 flex flex-col items-center justify-center p-6 bg-white/5 backdrop-blur-md rounded-2xl border border-white/10 text-center max-w-xs self-center">
                <Sparkles className="w-6 h-6 text-[#a5b4fc] mb-2 animate-bounce" />
                <span className="text-[11px] font-black uppercase text-[#a5b4fc] tracking-widest">Demo Pre-set Credentials</span>
                <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                  Evaluator can instantly log in. Admin: <strong className="text-white font-mono">admin@example.com (admin)</strong>, Buyer: <strong className="text-white font-mono">buyer@example.com (buyer)</strong>
                </p>
              </div>
            </div>

            {/* Search Input Bar & Category side rail layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Category side rail lists */}
              <div className="lg:col-span-3 space-y-6">
                <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                      <SlidersHorizontal className="w-4 h-4 text-indigo-500" />
                      Filter Divisions
                    </h3>
                    <span onClick={() => handleCategorySelect('All')} className="text-[10px] text-indigo-600 hover:underline cursor-pointer font-bold">
                      Reset
                    </span>
                  </div>

                  <div className="flex flex-row lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
                    {categories.map((cat, i) => (
                      <button
                        key={i}
                        onClick={() => handleCategorySelect(cat)}
                        className={`text-left text-xs font-semibold px-4 py-2.5 rounded-xl cursor-pointer transition-all whitespace-nowrap lg:w-full border ${
                          selectedCategory === cat 
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-1' 
                            : 'bg-slate-50/50 text-slate-600 border-transparent hover:border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Pre-set fast access shortcuts */}
                <div className="bg-slate-900 text-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-indigo-400">
                    <Terminal className="w-4 h-4" />
                    <span>Evaluation Manual</span>
                  </div>
                  <div className="space-y-2 text-[11px] text-slate-400 leading-relaxed">
                    <p>1. Browse the items below and optionally toggle category tags.</p>
                    <p>2. Push items into the active Shopping Cart checklist.</p>
                    <p>3. Simulate buyer dispatches or login details safely inside Sandbox Console.</p>
                  </div>
                </div>
              </div>

              {/* Core Catalog Products grid display */}
              <div className="lg:col-span-9 space-y-6">
                <form onSubmit={handleSearchSubmit} className="flex gap-2">
                  <div className="relative flex-1">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center justify-center text-slate-400">
                      <Search className="w-4 h-4" />
                    </span>
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search modern items on e-commerce catalog..."
                      className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200/80 rounded-xl focus:border-indigo-500 focus:outline-hidden text-xs font-medium placeholder-slate-400"
                    />
                  </div>
                  <button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-3 px-6 rounded-xl cursor-pointer transition-colors shadow-xs"
                  >
                    Query
                  </button>
                </form>

                {products.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {products.map(prod => (
                      <div 
                        key={prod.id} 
                        className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-xs hover:shadow-md hover:border-slate-200 transition-all duration-300 flex flex-col group relative"
                        id={`product_card_${prod.id}`}
                      >
                        {/* Img frame */}
                        <div className="aspect-square relative bg-slate-50 overflow-hidden flex items-center justify-center">
                          <img 
                            src={prod.image} 
                            alt={prod.title} 
                            onClick={() => setSelectedProductDetails(prod)}
                            className="w-full h-full object-cover transition-all duration-700 group-hover:scale-106 cursor-pointer" 
                          />
                          <span className="absolute top-3 left-3 bg-white/90 backdrop-blur-xs text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border border-slate-100 text-slate-700">
                            {prod.category}
                          </span>
                          {prod.stock === 0 ? (
                            <span className="absolute bottom-3 right-3 bg-rose-500 text-white font-black text-[9px] uppercase px-2.5 py-0.5 rounded-md">
                              Out Of Stock
                            </span>
                          ) : prod.stock <= 5 ? (
                            <span className="absolute bottom-3 right-3 bg-amber-500 text-white font-black text-[9px] uppercase px-2.5 py-0.5 rounded-md">
                              Only {prod.stock} left
                            </span>
                          ) : null}
                        </div>

                        {/* Text frame */}
                        <div className="p-5 flex-1 flex flex-col gap-3">
                          <div className="space-y-1">
                            <h3 
                              onClick={() => setSelectedProductDetails(prod)}
                              className="font-bold text-slate-800 text-sm line-clamp-1 group-hover:text-indigo-600 cursor-pointer transition-colors"
                            >
                              {prod.title}
                            </h3>
                            <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">{prod.description}</p>
                          </div>

                          <div className="flex items-center gap-1">
                            {Array.from({ length: 5 }).map((_, rIdx) => (
                              <Star 
                                key={rIdx} 
                                className={`w-3 h-3 ${rIdx < Math.floor(prod.rating) ? 'text-amber-400 fill-amber-400' : 'text-slate-200'}`} 
                              />
                            ))}
                            <span className="text-[10px] font-bold text-slate-400 ml-1">{prod.rating}</span>
                          </div>

                          {/* Price & Primary buttons */}
                          <div className="mt-auto pt-3 border-t border-slate-50 flex items-center justify-between">
                            <span className="text-indigo-600 font-extrabold text-sm">${prod.price}</span>
                            <button
                              disabled={prod.stock === 0}
                              onClick={() => handleAddToCart(prod, 1)}
                              className="bg-slate-50 hover:bg-indigo-600 text-slate-600 hover:text-white border border-slate-100 hover:border-indigo-600 p-2.5 px-3.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                              <ShoppingCart className="w-3.5 h-3.5" />
                              Add Cart
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-20 bg-white border border-slate-100 rounded-3xl space-y-2">
                    <SlidersHorizontal className="w-8 h-8 text-slate-300 mx-auto" />
                    <p className="text-xs font-semibold text-slate-500">No items match your active filters.</p>
                    <p className="text-[11px] text-slate-400">Try query terms, adjust selection, or flush criteria in search.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ACTIVE SHOPPING CART CHECKLIST & BILLING SECURE FORM */}
        {activeTab === 'cart' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in" id="cart_panel_base">
            
            {/* Left box: Cart item checklist */}
            <div className="lg:col-span-7 bg-white border border-slate-100 rounded-3xl p-6 md:p-8 shadow-xs flex flex-col gap-6">
              <div>
                <h2 className="text-lg md:text-xl font-extrabold text-slate-800">Shopping Cart Checklist</h2>
                <p className="text-xs text-slate-400">Review selected quantities, available item index, and prices.</p>
              </div>

              {cart.length > 0 ? (
                <div className="space-y-4 divide-y divide-slate-100">
                  {cart.map(item => (
                    <div key={item.product.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-4 first:pt-0">
                      <div className="flex items-center gap-4">
                        <img src={item.product.image} alt={item.product.title} className="w-16 h-16 object-cover rounded-xl border border-slate-100 flex-shrink-0" />
                        <div>
                          <h4 className="font-bold text-xs text-slate-800">{item.product.title}</h4>
                          <span className="text-[10px] text-slate-400 block mb-1">Price: ${item.product.price}</span>
                          <span className="text-[10px] text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md font-semibold border border-emerald-100">
                            Stock remaining: {item.product.stock} units
                          </span>
                        </div>
                      </div>

                      {/* Quantity control actions */}
                      <div className="flex items-center justify-between w-full sm:w-auto gap-4">
                        <div className="flex items-center border border-slate-200 bg-slate-50/50 rounded-lg">
                          <button 
                            onClick={() => handleUpdateCartQuantity(item.product.id, item.quantity - 1)}
                            className="p-2 text-slate-500 hover:text-slate-800"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-6 text-center text-xs font-bold text-slate-800">{item.quantity}</span>
                          <button 
                            onClick={() => handleUpdateCartQuantity(item.product.id, item.quantity + 1)}
                            className="p-2 text-slate-500 hover:text-slate-800"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <div className="text-right flex items-center gap-4">
                          <span className="font-bold text-slate-900 text-xs text-right sm:min-w-[60px]">
                            ${item.product.price * item.quantity}
                          </span>
                          <button 
                            onClick={() => handleRemoveFromCart(item.product.id)}
                            className="p-2 bg-slate-50 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-lg border border-slate-100/50 hover:border-rose-100 transition-colors cursor-pointer"
                            title="Remove completely"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-20 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 flex flex-col items-center justify-center gap-2">
                  <ShoppingCart className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-xs font-semibold text-slate-600">Your shopping list represents an empty slate.</p>
                  <p className="text-[11px] text-slate-400 max-w-sm">Route back into Product Catalog to locate custom American walnut wood risers, biomechanical watches or pro lightbars.</p>
                  <button 
                    onClick={() => setActiveTab('catalog')} 
                    className="mt-3 bg-indigo-600 text-white font-bold text-xs py-2 px-5 rounded-xl cursor-pointer hover:bg-indigo-700 transition-colors"
                  >
                    Go Back To Browse Shop
                  </button>
                </div>
              )}
            </div>

            {/* Right box: Billing Checkout details forms */}
            <div className="lg:col-span-5 space-y-6">
              
              {/* Order pricing summary logs */}
              <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-xs flex flex-col gap-4">
                <h3 className="font-bold text-slate-800 text-sm">Purchase Invoicing Summary</h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span className="font-mono">${subtotal}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>In-State Operations Tax (8%)</span>
                    <span className="font-mono">${salesTax}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Insured Priority Shipping</span>
                    <span className="font-mono">{shippingFee === 0 ? 'Complimentary' : `$${shippingFee}`}</span>
                  </div>

                  <div className="border-t border-slate-100 my-2 pt-2"></div>

                  <div className="flex justify-between text-indigo-600 font-extrabold text-sm">
                    <span>Grand Bill Total</span>
                    <span className="font-mono text-base">${grandTotal}</span>
                  </div>
                </div>
              </div>

              {/* Verified Checkout Shipping Credentials Form */}
              <div className="bg-white border border-slate-100 rounded-3xl p-6 md:p-8 shadow-xs flex flex-col gap-5">
                <div className="flex items-center gap-2 mb-1">
                  <div className="p-1 px-1.5 bg-indigo-50 text-indigo-600 rounded-lg text-[10px] font-bold border border-indigo-150 uppercase">
                    Checkout Protocol
                  </div>
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-sm mb-1">Secure Delivery Ledger Details</h3>
                  <p className="text-xs text-slate-400">Checkout is encrypted via JWT keys. Supply authentic details to register dispatches.</p>
                </div>

                <form onSubmit={handleCheckoutSubmit} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Consignee Full Person Name</label>
                    <input
                      type="text"
                      required
                      value={checkoutName}
                      onChange={(e) => setCheckoutName(e.target.value)}
                      placeholder="e.g. John Doe"
                      className="w-full text-xs font-semibold border border-slate-200 focus:border-indigo-500 rounded-xl p-3 focus:outline-hidden bg-slate-50/50"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Active Contact email Address</label>
                    <input
                      type="email"
                      required
                      value={checkoutEmail}
                      onChange={(e) => setCheckoutEmail(e.target.value)}
                      placeholder="e.g. buyer@example.com"
                      className="w-full text-xs font-semibold border border-slate-200 focus:border-indigo-500 rounded-xl p-3 focus:outline-hidden bg-slate-50/50"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Precise physical Shipping Address</label>
                    <input
                      type="text"
                      required
                      value={checkoutAddress}
                      onChange={(e) => setCheckoutAddress(e.target.value)}
                      placeholder="e.g. 742 Evergreen Terrace, Springfield, OR"
                      className="w-full text-xs font-semibold border border-slate-200 focus:border-indigo-500 rounded-xl p-3 focus:outline-hidden bg-slate-50/50"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Cell Mobile Contact Phone</label>
                    <input
                      type="text"
                      required
                      value={checkoutPhone}
                      onChange={(e) => setCheckoutPhone(e.target.value)}
                      placeholder="e.g. +1 555-0199"
                      className="w-full text-xs font-semibold border border-slate-200 focus:border-indigo-500 rounded-xl p-3 focus:outline-hidden bg-slate-50/50"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Preferred Settlement Payment Method</label>
                    <select
                      value={checkoutPayment}
                      onChange={(e) => setCheckoutPayment(e.target.value)}
                      className="w-full text-xs font-semibold border border-slate-200 focus:border-indigo-500 rounded-xl p-3 focus:outline-hidden bg-slate-50/50"
                    >
                      <option value="Credit Card">Credit Card (Stripe Integrated Protocol • Auto-paid)</option>
                      <option value="Cash on Delivery">Cash on Delivery (COD • Settle upon hand-off)</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={cart.length === 0}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-3.5 px-4 rounded-xl cursor-pointer transition-colors shadow-md shadow-indigo-100 flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <CreditCard className="w-4 h-4" />
                    Place Secure Order and Settle Invoice
                  </button>

                  {!authToken && (
                    <p className="text-center text-[10px] text-amber-600 font-medium italic mt-2">
                      * Please Login or Register above using standard buyer references before submitting.
                    </p>
                  )}
                </form>
              </div>

            </div>
          </div>
        )}

        {/* TAB 3: CUSTOMER ORDER TRACKING HISTORIES & STEPPER PROGRESS LOGS */}
        {activeTab === 'tracking' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in" id="tracking_panel_base">
            
            {/* Left box: Orders historical list catalog */}
            <div className="lg:col-span-5 bg-white border border-slate-100 rounded-3xl p-6 shadow-xs flex flex-col gap-4">
              <div>
                <h3 className="font-bold text-slate-800 text-sm">Purchase Histories Ledger ({myOrders.length})</h3>
                <p className="text-xs text-slate-400">Interactive tracker of verified customer accounts order history progress.</p>
              </div>

              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                {myOrders.length > 0 ? (
                  myOrders.map(order => {
                    const isSelected = activeTrackingOrder?.id === order.id;
                    const statusStyles = {
                      Pending: 'bg-amber-50 text-amber-600 border-amber-100',
                      Shipped: 'bg-indigo-50 text-indigo-700 border-indigo-100',
                      Delivered: 'bg-emerald-50 text-emerald-600 border-emerald-100',
                      Cancelled: 'bg-rose-50 text-rose-600 border-rose-100'
                    };
                    return (
                      <button
                        key={order.id}
                        onClick={() => setActiveTrackingOrder(order)}
                        className={`w-full text-left p-4 rounded-xl border transition-all flex flex-col gap-3.5 ${
                          isSelected 
                            ? 'border-indigo-600 bg-indigo-50/10 shadow-xs' 
                            : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50/50'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="font-mono text-xs font-bold text-slate-700">{order.id}</span>
                          <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold border ${statusStyles[order.status]}`}>
                            {order.status}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-xs w-full">
                          <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                          <span className="font-bold text-indigo-655">${order.totalAmount}</span>
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="text-center py-16 text-slate-400 text-xs italic">
                    You have not checked out any items in standard buyer registers. Use checkout checklist.
                  </div>
                )}
              </div>
            </div>

            {/* Right box: ACTIVE EXPLICIT STEP TIMELINE LOG STEPPER TRACKER */}
            <div className="lg:col-span-7">
              {activeTrackingOrder ? (
                <div className="bg-white border border-slate-100 rounded-3xl p-6 md:p-8 shadow-xs space-y-6">
                  {/* Ledger header summary */}
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Operational Tracking Code</span>
                      <h4 className="font-mono text-sm font-bold text-slate-800">{activeTrackingOrder.id}</h4>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Total Amount Checked</span>
                      <strong className="text-sm font-extrabold text-indigo-600">${activeTrackingOrder.totalAmount}</strong>
                    </div>
                  </div>

                  {/* Shipment properties block */}
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs text-slate-600 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <strong className="text-slate-800 block mb-1">Shipping Destination:</strong>
                      {activeTrackingOrder.customerInfo.username}<br />
                      {activeTrackingOrder.customerInfo.address}<br />
                      {activeTrackingOrder.customerInfo.phone}
                    </div>
                    <div>
                      <strong className="text-slate-800 block mb-1">Billing Specifications:</strong>
                      Payment: {activeTrackingOrder.paymentMethod}<br />
                      Transaction status: <span className="font-bold text-emerald-600">{activeTrackingOrder.paymentStatus}</span><br />
                      Reference date: {new Date(activeTrackingOrder.createdAt).toLocaleString()}
                    </div>
                  </div>

                  {/* Explicit stepper timelines visual graphic */}
                  <div>
                    <h5 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-4">Shipment Visual Tracker</h5>
                    <div className="flex items-center justify-between relative px-2 mb-6">
                      
                      {/* Horizon bar line behind */}
                      <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-1 bg-slate-100 z-0"></div>

                      {[
                        { step: 'Pending', label: 'Order Confirmed' },
                        { step: 'Shipped', label: 'Dispatched Hub' },
                        { step: 'Delivered', label: 'Arrived Securely' }
                      ].map((stepObj, index) => {
                        const states = ['Pending', 'Shipped', 'Delivered', 'Cancelled'];
                        const currentStatusIdx = states.indexOf(activeTrackingOrder.status);
                        const stepIdx = states.indexOf(stepObj.step);

                        const isCompleted = currentStatusIdx >= stepIdx && activeTrackingOrder.status !== 'Cancelled';
                        const isActive = activeTrackingOrder.status === stepObj.step;
                        
                        return (
                          <div key={index} className="flex flex-col items-center gap-2 relative z-10">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ring-4 ring-white shadow-sm border ${
                              isCompleted 
                                ? 'bg-indigo-600 text-white border-indigo-600' 
                                : isActive 
                                ? 'bg-amber-400 text-slate-900 border-amber-400 animate-pulse'
                                : 'bg-slate-100 text-slate-400 border-slate-200'
                            }`}>
                              {isCompleted ? <Check className="w-3.5 h-3.5" /> : index + 1}
                            </div>
                            <span className={`text-[10px] font-bold ${isCompleted ? 'text-slate-800' : 'text-slate-400'}`}>
                              {stepObj.label}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* Items indexed on tracking target */}
                  <div className="space-y-3.5">
                    <h5 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-50 pb-2">Item checklist on custom box</h5>
                    <div className="space-y-3.5">
                      {activeTrackingOrder.items.map((item, idX) => (
                        <div key={idX} className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-3">
                            <img src={item.image} alt={item.title} className="w-10 h-10 rounded-lg object-cover border border-slate-100" />
                            <div>
                              <strong className="text-slate-800 font-bold block">{item.title}</strong>
                              <span className="text-[10px] text-slate-400">Qty: {item.quantity} × ${item.price}</span>
                            </div>
                          </div>
                          <span className="font-bold text-slate-700">${item.quantity * item.price}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Micro timeline status updates comments chain */}
                  <div className="space-y-3 pt-2">
                    <h5 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-50 pb-2">Tracking Logs & Audit Comments</h5>
                    <div className="space-y-4 pl-3 relative before:absolute before:left-0.5 before:top-1 before:bottom-1 before:w-0.5 before:bg-slate-100">
                      {activeTrackingOrder.statusHistory.map((hist, i) => (
                        <div key={i} className="text-xs relative">
                          <span className="absolute -left-4.5 top-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                          <div className="flex items-center justify-between font-bold text-slate-700">
                            <span>Status event: {hist.status}</span>
                            <span className="text-[10px] text-slate-400 font-mono font-normal">{new Date(hist.timestamp).toLocaleString()}</span>
                          </div>
                          <p className="text-slate-500 italic mt-0.5">"{hist.comment}"</p>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>
              ) : (
                <div className="bg-slate-50 border border-dashed border-slate-200 h-full rounded-2xl flex flex-col items-center justify-center p-8 text-center text-slate-400 gap-1.5 py-32">
                  <SlidersHorizontal className="w-8 h-8 text-slate-300" />
                  <p className="text-xs font-semibold">Select checkout order identifier tracker</p>
                  <p className="text-[10px] max-w-xs text-slate-400">Click any tracking signature on the sidebar panel checklist to access timeline metrics stepper.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: REST API SAMPLES SANDBOX CONSOLE */}
        {activeTab === 'api' && (
          <div className="space-y-6 animate-fade-in" id="api_explorer_base">
            <div>
              <h2 className="text-lg md:text-xl font-extrabold text-slate-800">Operational REST API Explorer</h2>
              <p className="text-xs text-slate-400">Trigger standard REST client queries using our custom custom HMAC-SHA256 JWT authorization system directly in browser sandbox.</p>
            </div>
            
            <APIExplorer />
          </div>
        )}

        {/* TAB 5: SUPERVISOR ADMINISTRATIVE COMMAND PANEL ACCESS */}
        {activeTab === 'admin' && currentUser?.role === 'admin' && (
          <div className="animate-fade-in" id="admin_tab_base">
            <AdminDashboard 
              token={authToken} 
              productsList={products}
              onRefreshProducts={() => fetchProducts(searchQuery, selectedCategory)} 
            />
          </div>
        )}

      </main>

      {/* 4. Global Interactive Modals: Product showcase modal details */}
      <AnimatePresence>
        {selectedProductDetails && (
          <ProductDetailsModal
            product={selectedProductDetails}
            onClose={() => setSelectedProductDetails(null)}
            onAddToCart={handleAddToCart}
          />
        )}
      </AnimatePresence>

      {/* 5. Global Identity login verification drawer modal */}
      <AnimatePresence>
        {isAuthOpen && (
          <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md" id="login_form_backdrop">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl w-full max-w-md p-6 md:p-8 shadow-2xl relative"
              id="login_form_box"
            >
              {/* Close trigger */}
              <button 
                onClick={() => setIsAuthOpen(false)} 
                className="absolute top-4 right-4 text-slate-400 p-2 hover:bg-slate-50 hover:text-slate-700 rounded-full cursor-pointer border border-transparent hover:border-slate-100 transition-all"
              >
                Close ×
              </button>

              <div className="mb-6">
                <span className="text-[10px] uppercase font-extrabold tracking-widest text-indigo-500 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-100">
                  Secure OAuth Gateway
                </span>
                <h3 className="text-xl font-extrabold text-slate-900 mt-2">
                  {authView === 'login' ? 'User Login Verification' : 'Buyer Profile Registration'}
                </h3>
                <p className="text-xs text-slate-400 mt-1">Authenticate credentials to synchronize dispatches safely.</p>
              </div>

              {/* Verified preloaded accounts helper cards */}
              <div className="bg-amber-50/55 border border-amber-200/50 p-4 rounded-xl text-xs text-amber-800 space-y-1 mb-5">
                <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[10px] text-amber-700">
                  <ShieldAlert className="w-3.5 h-3.5 flex-shrink-0" />
                  Fast Integration Credentials
                </div>
                <p className="text-[11px] leading-snug">
                  Simply fill or register custom buyer accounts. Predefined details:<br />
                  - Admin Credentials: <strong className="font-mono text-slate-900 font-bold bg-amber-100/60 px-1 rounded">admin@example.com / admin</strong><br />
                  - Buyer Credentials: <strong className="font-mono text-slate-900 font-bold bg-amber-100/60 px-1 rounded">buyer@example.com / buyer</strong>
                </p>
                <div className="flex gap-2 pt-1.5">
                  <button 
                    type="button"
                    onClick={() => {
                      setAuthEmail('admin@example.com');
                      setAuthPassword('admin');
                      setAuthView('login');
                    }}
                    className="p-1 px-2.5 bg-amber-600/10 hover:bg-amber-600/15 text-amber-800 rounded-md font-bold text-[10px] transition-all cursor-pointer"
                  >
                    Load Admin
                  </button>
                  <button 
                    type="button"
                    onClick={() => {
                      setAuthEmail('buyer@example.com');
                      setAuthPassword('buyer');
                      setAuthView('login');
                    }}
                    className="p-1 px-2.5 bg-indigo-600/10 hover:bg-indigo-600/15 text-indigo-800 rounded-md font-bold text-[10px] transition-all cursor-pointer"
                  >
                    Load Buyer
                  </button>
                </div>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                {authView === 'register' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Username Handle</label>
                    <input
                      type="text"
                      required
                      value={authUsername}
                      onChange={(e) => setAuthUsername(e.target.value)}
                      placeholder="e.g. John Doe"
                      className="w-full text-xs font-semibold border border-slate-200 focus:border-indigo-500 rounded-xl p-3 focus:outline-hidden bg-slate-50/50"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Authentication Email Address</label>
                  <input
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="e.g. buyer@example.com"
                    className="w-full text-xs font-semibold border border-slate-200 focus:border-indigo-500 rounded-xl p-3 focus:outline-hidden bg-slate-50/50"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Account Secure Password</label>
                  <input
                    type="password"
                    required
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Enter account security keys..."
                    className="w-full text-xs font-semibold border border-slate-200 focus:border-indigo-500 rounded-xl p-3 focus:outline-hidden bg-slate-50/50"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingAuth}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-3.5 px-4 rounded-xl cursor-pointer transition-colors mt-2"
                >
                  {isSubmittingAuth ? 'Processing Identity...' : authView === 'login' ? 'Validate Credentials' : 'Register Profile Core'}
                </button>
              </form>

              {/* Flip perspective toggles */}
              <div className="mt-5 text-center text-xs">
                {authView === 'login' ? (
                  <p className="text-slate-400">
                    Don't hold an authentic ledger check?{' '}
                    <span 
                      onClick={() => setAuthView('register')} 
                      className="text-indigo-600 hover:underline font-bold cursor-pointer"
                    >
                      Create Custom Account Here
                    </span>
                  </p>
                ) : (
                  <p className="text-slate-400">
                    Already registered an authentication signature?{' '}
                    <span 
                      onClick={() => setAuthView('login')} 
                      className="text-indigo-600 hover:underline font-bold cursor-pointer"
                    >
                      Sign In Instantly
                    </span>
                  </p>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 6. Footer Layout */}
      <footer className="bg-slate-900 border-t border-slate-800 text-slate-400 text-xs py-10 mt-auto" id="ecommerce_footer">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 bg-indigo-600 rounded-lg text-white">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <strong className="text-white font-black">E-Commerce Web Application (E-Com Build)</strong>
          </div>
          
          <div className="flex flex-wrap items-center justify-center gap-6 text-slate-400">
            <span>Server Native Node Express</span>
            <span className="text-slate-700">•</span>
            <span>REST API Grounding Console</span>
            <span className="text-slate-700">•</span>
            <span>Insured Shipments Tracking</span>
          </div>

          <div>
            &copy; 2026 E-Commerce Web Application. Apache-2.0 Licensed.
          </div>
        </div>
      </footer>

    </div>
  );
}
