/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = 3000;
const DB_PATH = path.join(process.cwd(), 'db.json');
const JWT_SECRET = process.env.JWT_SECRET || 'supersecure_ecommerce_secret_key_2026';

app.use(express.json());

// Password security helpers
function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password + 'ecommerce_salt_2026').digest('hex');
}

// Custom HMAC SHA256 JWT Token system - Zero external dependency issues
function signJWT(payload: any): string {
  const header = { alg: 'HS256', typ: 'JWT' };
  const encodedHeader = Buffer.from(JSON.stringify(header)).toString('base64url');
  // Safe default 24h expiration
  const exp = Math.floor(Date.now() / 1000) + 24 * 60 * 60;
  const encodedPayload = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest('base64url');
    
  return `${encodedHeader}.${encodedPayload}.${signature}`;
}

function verifyJWT(token: string): any {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [headerB64, payloadB64, signature] = parts;
    const computedSignature = crypto
      .createHmac('sha256', JWT_SECRET)
      .update(`${headerB64}.${payloadB64}`)
      .digest('base64url');
      
    if (computedSignature !== signature) return null;
    
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8'));
    if (payload.exp && Date.now() / 1000 > payload.exp) {
      return null; // Expired
    }
    return payload;
  } catch {
    return null;
  }
}

// Database initial seeding and load/save helper
interface SeedProduct {
  id: string;
  title: string;
  description: string;
  price: number;
  image: string;
  category: string;
  stock: number;
  rating: number;
  createdAt: string;
}

interface DBStructure {
  users: Array<{
    id: string;
    username: string;
    email: string;
    passwordHash: string;
    role: 'admin' | 'user';
    createdAt: string;
  }>;
  products: SeedProduct[];
  orders: Array<any>;
  categories: string[];
}

const DEFAULT_PRODUCTS: SeedProduct[] = [
  {
    id: 'prod_1',
    title: 'Aura Noise-Cancelling Headphones',
    price: 299,
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=80',
    category: 'Electronics',
    description: 'Experience acoustic perfection with active noise cancellation, premium memory foam earcups, and up to 40 hours of masterfully clear playback.',
    stock: 15,
    rating: 4.8,
    createdAt: new Date().toISOString()
  },
  {
    id: 'prod_2',
    title: 'Minimalist Mechanical Keyboard',
    price: 149,
    image: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&auto=format&fit=crop&q=80',
    category: 'Office',
    description: 'Compact 75% mechanical keyboard featuring hot-swappable tactile switches, sandblasted aluminum plate, and clean warm-white backlit keys.',
    stock: 8,
    rating: 4.7,
    createdAt: new Date().toISOString()
  },
  {
    id: 'prod_3',
    title: 'Chronos Smart Touch Watch',
    price: 199,
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80',
    category: 'Wearables',
    description: 'Sleek biometric tracker concealed inside a classic stainless steel form factor with genuine Full Grain Italian leather strap.',
    stock: 12,
    rating: 4.6,
    createdAt: new Date().toISOString()
  },
  {
    id: 'prod_4',
    title: 'Prism Ambient Lightbar',
    price: 59,
    image: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=600&auto=format&fit=crop&q=80',
    category: 'Lifestyle',
    description: 'Dual-zone dynamic lighting setup designed to align synchronized visual atmospheres directly with your music and workspace screens.',
    stock: 25,
    rating: 4.5,
    createdAt: new Date().toISOString()
  },
  {
    id: 'prod_5',
    title: 'Ergonomic Walnut Monitor Riser',
    price: 119,
    image: 'https://images.unsplash.com/photo-1527443195091-2a1e340919d8?w=600&auto=format&fit=crop&q=80',
    category: 'Office',
    description: 'Sustainably sourced American Walnut riser designed to bring screens to eye-level while clearing beautiful lower tray workspace.',
    stock: 10,
    rating: 4.9,
    createdAt: new Date().toISOString()
  },
  {
    id: 'prod_6',
    title: 'Duo-Charge Premium Wireless Pad',
    price: 79,
    image: 'https://images.unsplash.com/photo-1622445262465-2481c4574875?w=600&auto=format&fit=crop&q=80',
    category: 'Electronics',
    description: 'Fast 15W dual-pad standard wireless charger clad in premium water-repellent wool fabric and heavy aluminum base.',
    stock: 30,
    rating: 4.3,
    createdAt: new Date().toISOString()
  },
  {
    id: 'prod_7',
    title: 'Polaris Merino Wool Beanie',
    price: 45,
    image: 'https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?w=600&auto=format&fit=crop&q=80',
    category: 'Lifestyle',
    description: 'Ultra-soft, temperature-regulating Merino wool winter cap engineered with dual-layer ribbing for the cold weather Explorer.',
    stock: 20,
    rating: 4.7,
    createdAt: new Date().toISOString()
  },
  {
    id: 'prod_8',
    title: 'Titanium EDC Fountain Pen',
    price: 89,
    image: 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?w=600&auto=format&fit=crop&q=80',
    category: 'Office',
    description: 'Super lightweight, precisely balanced writing instrument milled from Grade 5 aerospace titanium, with a pre-tuned medium steel nib.',
    stock: 5,
    rating: 4.8,
    createdAt: new Date().toISOString()
  }
];

function loadDB(): DBStructure {
  try {
    if (!fs.existsSync(DB_PATH)) {
      const initialDB: DBStructure = {
        users: [
          {
            id: 'usr_admin',
            username: 'admin',
            email: 'admin@example.com',
            passwordHash: hashPassword('admin'),
            role: 'admin',
            createdAt: new Date().toISOString()
          },
          {
            id: 'usr_buyer',
            username: 'buyer',
            email: 'buyer@example.com',
            passwordHash: hashPassword('buyer'),
            role: 'user',
            createdAt: new Date().toISOString()
          }
        ],
        products: DEFAULT_PRODUCTS,
        orders: [],
        categories: ['Electronics', 'Office', 'Wearables', 'Lifestyle']
      };
      fs.writeFileSync(DB_PATH, JSON.stringify(initialDB, null, 2));
      return initialDB;
    }
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(raw);
  } catch (error) {
    console.error('Error loading DB, returning initial', error);
    return { users: [], products: DEFAULT_PRODUCTS, orders: [], categories: [] };
  }
}

function saveDB(data: DBStructure) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('Error saving DB', error);
  }
}

// Middleware: Authenticate & Authorize
function authenticateToken(req: any, res: any, next: any) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Authentication token required' });
  }
  
  const decodedPayload = verifyJWT(token);
  if (!decodedPayload) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
  
  req.user = decodedPayload;
  next();
}

function requireAdmin(req: any, res: any, next: any) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied: Administrator privileges required' });
  }
  next();
}

// --- REST API ENDPOINTS ---

// Auth Endpoints
app.post('/api/auth/register', (req, res) => {
  const { username, email, password } = req.body;
  
  if (!username || !email || !password) {
    return res.status(400).json({ error: 'All fields are strictly required' });
  }
  
  const db = loadDB();
  const emailLower = email.trim().toLowerCase();
  
  const existingUser = db.users.find(u => u.email.toLowerCase() === emailLower || u.username.toLowerCase() === username.trim().toLowerCase());
  if (existingUser) {
    return res.status(400).json({ error: 'User with this email or username already exists' });
  }
  
  const newUser = {
    id: 'usr_' + Math.random().toString(36).substr(2, 9),
    username: username.trim(),
    email: emailLower,
    passwordHash: hashPassword(password),
    role: 'user' as const,
    createdAt: new Date().toISOString()
  };
  
  db.users.push(newUser);
  saveDB(db);
  
  const token = signJWT({ id: newUser.id, username: newUser.username, email: newUser.email, role: newUser.role });
  
  res.status(201).json({
    message: 'User registered successfully',
    token,
    user: { id: newUser.id, username: newUser.username, email: newUser.email, role: newUser.role }
  });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  
  const db = loadDB();
  const emailLower = email.trim().toLowerCase();
  
  const user = db.users.find(u => u.email.toLowerCase() === emailLower);
  if (!user || user.passwordHash !== hashPassword(password)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  
  const token = signJWT({ id: user.id, username: user.username, email: user.email, role: user.role });
  
  res.json({
    message: 'Login successful',
    token,
    user: { id: user.id, username: user.username, email: user.email, role: user.role }
  });
});

app.get('/api/auth/me', authenticateToken, (req: any, res) => {
  res.json({ user: req.user });
});

// Products CRUD Endpoints
app.get('/api/products', (req, res) => {
  const db = loadDB();
  const { q, category } = req.query;
  
  let list = [...db.products];
  
  if (q) {
    const search = String(q).toLowerCase();
    list = list.filter(p => p.title.toLowerCase().includes(search) || p.description.toLowerCase().includes(search));
  }
  
  if (category && category !== 'All') {
    list = list.filter(p => p.category.toLowerCase() === String(category).toLowerCase());
  }
  
  res.json(list);
});

app.get('/api/products/:id', (req, res) => {
  const db = loadDB();
  const product = db.products.find(p => p.id === req.params.id);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }
  res.json(product);
});

app.post('/api/products', authenticateToken, requireAdmin, (req, res) => {
  const { title, description, price, image, category, stock } = req.body;
  if (!title || !description || price === undefined || !image || !category || stock === undefined) {
    return res.status(400).json({ error: 'All fields are required to create a product' });
  }
  
  const db = loadDB();
  const newProduct: SeedProduct = {
    id: 'prod_' + Math.random().toString(36).substr(2, 9),
    title: String(title),
    description: String(description),
    price: Number(price),
    image: String(image),
    category: String(category),
    stock: Number(stock),
    rating: 5.0, // default new rating
    createdAt: new Date().toISOString()
  };
  
  db.products.push(newProduct);
  
  // Auto add category if it doesn't exist
  if (!db.categories.includes(String(category))) {
    db.categories.push(String(category));
  }
  
  saveDB(db);
  res.status(201).json(newProduct);
});

app.put('/api/products/:id', authenticateToken, requireAdmin, (req, res) => {
  const { title, description, price, image, category, stock } = req.body;
  const db = loadDB();
  const idx = db.products.findIndex(p => p.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Product not found' });
  }
  
  const updatedProduct = {
    ...db.products[idx],
    title: title !== undefined ? String(title) : db.products[idx].title,
    description: description !== undefined ? String(description) : db.products[idx].description,
    price: price !== undefined ? Number(price) : db.products[idx].price,
    image: image !== undefined ? String(image) : db.products[idx].image,
    category: category !== undefined ? String(category) : db.products[idx].category,
    stock: stock !== undefined ? Number(stock) : db.products[idx].stock,
  };
  
  db.products[idx] = updatedProduct;
  
  if (category && !db.categories.includes(String(category))) {
    db.categories.push(String(category));
  }
  
  saveDB(db);
  res.json(updatedProduct);
});

app.delete('/api/products/:id', authenticateToken, requireAdmin, (req, res) => {
  const db = loadDB();
  const initialLen = db.products.length;
  db.products = db.products.filter(p => p.id !== req.params.id);
  
  if (db.products.length === initialLen) {
    return res.status(404).json({ error: 'Product not found' });
  }
  
  saveDB(db);
  res.json({ message: 'Product deleted successfully', id: req.params.id });
});

// Categories Endpoints
app.get('/api/categories', (req, res) => {
  const db = loadDB();
  res.json(db.categories);
});

app.post('/api/categories', authenticateToken, requireAdmin, (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Category name is required' });
  
  const db = loadDB();
  const normalized = name.trim();
  if (db.categories.includes(normalized)) {
    return res.status(400).json({ error: 'Category already exists' });
  }
  
  db.categories.push(normalized);
  saveDB(db);
  res.status(201).json({ categories: db.categories });
});

app.delete('/api/categories/:name', authenticateToken, requireAdmin, (req, res) => {
  const db = loadDB();
  db.categories = db.categories.filter(c => c !== req.params.name);
  saveDB(db);
  res.json({ message: 'Category removed', categories: db.categories });
});

// Orders Endpoints
app.get('/api/orders', authenticateToken, (req: any, res) => {
  const db = loadDB();
  if (req.user.role === 'admin') {
    res.json(db.orders);
  } else {
    const userOrders = db.orders.filter(o => o.userId === req.user.id);
    res.json(userOrders);
  }
});

app.post('/api/orders', authenticateToken, (req: any, res) => {
  const { customerInfo, items, paymentMethod } = req.body;
  
  if (!customerInfo || !items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Valid billing/shipping details and items are required' });
  }
  
  const db = loadDB();
  let totalAmount = 0;
  const processedItems = [];
  
  // Validate stock and count totals
  for (const item of items) {
    const product = db.products.find(p => p.id === item.productId);
    if (!product) {
      return res.status(400).json({ error: `Product ${item.title || item.productId} no longer exists` });
    }
    if (product.stock < item.quantity) {
      return res.status(400).json({ error: `Insufficient stock for ${product.title}. Only ${product.stock} items available.` });
    }
    
    product.stock -= item.quantity;
    totalAmount += product.price * item.quantity;
    processedItems.push({
      productId: product.id,
      title: product.title,
      quantity: item.quantity,
      price: product.price,
      image: product.image
    });
  }
  
  const timestamp = new Date().toISOString();
  const newOrder = {
    id: 'ord_' + Math.random().toString(36).substr(2, 9),
    userId: req.user.id,
    customerInfo,
    items: processedItems,
    totalAmount,
    status: 'Pending',
    statusHistory: [
      {
        status: 'Pending',
        timestamp,
        comment: 'Order placed and confirmed by system.'
      }
    ],
    paymentStatus: paymentMethod === 'Credit Card' ? 'Paid' : 'Pending',
    paymentMethod: paymentMethod || 'Credit Card',
    createdAt: timestamp
  };
  
  db.orders.unshift(newOrder); // Add to beginning of sequence
  saveDB(db);
  
  res.status(201).json(newOrder);
});

app.put('/api/orders/:id/status', authenticateToken, requireAdmin, (req, res) => {
  const { status, comment } = req.body;
  if (!status) return res.status(400).json({ error: 'Status is required' });
  
  const db = loadDB();
  const orderIndex = db.orders.findIndex(o => o.id === req.params.id);
  if (orderIndex === -1) {
    return res.status(404).json({ error: 'Order not found' });
  }
  
  const order = db.orders[orderIndex];
  order.status = status;
  order.statusHistory.push({
    status,
    timestamp: new Date().toISOString(),
    comment: comment || `Order status modified to ${status}`
  });
  
  if (status === 'Delivered') {
    order.paymentStatus = 'Paid';
  }
  
  saveDB(db);
  res.json(order);
});

// Users control (Admin only)
app.get('/api/users', authenticateToken, requireAdmin, (req, res) => {
  const db = loadDB();
  const userList = db.users.map(u => ({
    id: u.id,
    username: u.username,
    email: u.email,
    role: u.role,
    createdAt: u.createdAt
  }));
  res.json(userList);
});

app.put('/api/users/:id/role', authenticateToken, requireAdmin, (req: any, res) => {
  const { role } = req.body;
  if (role !== 'admin' && role !== 'user') {
    return res.status(400).json({ error: 'Invalid role' });
  }
  
  const db = loadDB();
  const user = db.users.find(u => u.id === req.params.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  if (user.id === req.user.id) {
    return res.status(400).json({ error: "Self-demotion or self-escalation is strictly barred" });
  }
  
  user.role = role;
  saveDB(db);
  res.json({ id: user.id, username: user.username, email: user.email, role: user.role });
});

app.delete('/api/users/:id', authenticateToken, requireAdmin, (req: any, res) => {
  const db = loadDB();
  const userIndex = db.users.findIndex(u => u.id === req.params.id);
  if (userIndex === -1) {
    return res.status(404).json({ error: 'User not found' });
  }
  if (db.users[userIndex].id === req.user.id) {
    return res.status(400).json({ error: 'Deleting own administrative account is barred' });
  }
  
  const deleted = db.users[userIndex];
  db.users.splice(userIndex, 1);
  saveDB(db);
  res.json({ message: 'User deleted successfully', id: deleted.id });
});

// Analytics Endpoint
app.get('/api/analytics', authenticateToken, requireAdmin, (req, res) => {
  const db = loadDB();
  
  const totalRevenue = db.orders
    .filter(o => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalAmount, 0);
    
  const totalOrders = db.orders.length;
  const totalUsers = db.users.length;
  const avgOrderValue = totalOrders > 0 ? Number((totalRevenue / totalOrders).toFixed(1)) : 0;
  
  // Category revenue split
  const catRev: { [key: string]: number } = {};
  db.orders
    .filter(o => o.status !== 'Cancelled')
    .forEach(order => {
      order.items.forEach((item: any) => {
        const prod = db.products.find(p => p.id === item.productId);
        const cat = prod ? prod.category : 'Electronics'; // fallback
        catRev[cat] = (catRev[cat] || 0) + (item.price * item.quantity);
      });
    });
    
  const categoryDistribution = Object.keys(catRev).map(cat => ({
    name: cat,
    value: catRev[cat]
  }));
  
  // Recent sales trend
  const salesMap: { [key: string]: number } = {};
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    salesMap[dateStr] = 0;
  }
  
  db.orders
    .filter(o => o.status !== 'Cancelled')
    .forEach(order => {
      const dateStr = new Date(order.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      if (salesMap[dateStr] !== undefined) {
        salesMap[dateStr] += order.totalAmount;
      }
    });
    
  const recentSales = Object.keys(salesMap).map(date => ({
    date,
    amount: salesMap[date]
  }));
  
  res.json({
    totalRevenue,
    totalOrders,
    totalUsers,
    avgOrderValue,
    categoryDistribution,
    recentSales
  });
});

// --- VITE MIDDLEWARE ---

async function startServer() {
  // Vite middleware in development mode
  if (process.env.DISABLE_HMR === 'true' || process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production static serving
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Express custom server running on http://localhost:${PORT}`);
  });
}

startServer();
