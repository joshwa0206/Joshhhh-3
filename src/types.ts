/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface User {
  id: string;
  username: string;
  email: string;
  role: 'admin' | 'user';
  createdAt: string;
}

export interface Product {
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

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface StatusHistoryEntry {
  status: 'Pending' | 'Shipped' | 'Delivered' | 'Cancelled';
  timestamp: string;
  comment: string;
}

export interface Order {
  id: string;
  userId: string;
  customerInfo: {
    username: string;
    email: string;
    address: string;
    phone: string;
  };
  items: Array<{
    productId: string;
    title: string;
    quantity: number;
    price: number;
    image: string;
  }>;
  totalAmount: number;
  status: 'Pending' | 'Shipped' | 'Delivered' | 'Cancelled';
  statusHistory: StatusHistoryEntry[];
  paymentStatus: 'Pending' | 'Paid' | 'Refunded';
  paymentMethod: string;
  createdAt: string;
}

export interface AnalyticsSummary {
  totalRevenue: number;
  totalOrders: number;
  totalUsers: number;
  avgOrderValue: number;
  categoryDistribution: Array<{ name: string; value: number }>;
  recentSales: Array<{ date: string; amount: number }>;
}
