/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Play, Clipboard, Check, RefreshCw, Layers, ShieldCheck, ShoppingBag, Database, Send } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Endpoint {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  description: string;
  requiresAuth: 'None' | 'User' | 'Admin';
  defaultBody?: string;
}

const ENDPOINTS: Endpoint[] = [
  {
    method: 'GET',
    path: '/api/products',
    description: 'Fetch all product catalog listings. Supports filters `q` and `category` as optional query parameters.',
    requiresAuth: 'None'
  },
  {
    method: 'POST',
    path: '/api/auth/login',
    description: 'Authenticate user or administrator, returning user object and signed JWT token.',
    requiresAuth: 'None',
    defaultBody: '{\n  "email": "buyer@example.com",\n  "password": "buyer"\n}'
  },
  {
    method: 'POST',
    path: '/api/auth/register',
    description: 'Register a new buyer account and auto-generate unique user reference and default client role.',
    requiresAuth: 'None',
    defaultBody: '{\n  "username": "tester",\n  "email": "tester@example.com",\n  "password": "password123"\n}'
  },
  {
    method: 'GET',
    path: '/api/orders',
    description: 'Retrieve order records. Returns user\'s individual orders. Returns ALL client orders if administrator.',
    requiresAuth: 'User'
  },
  {
    method: 'POST',
    path: '/api/orders',
    description: 'Place a secure purchase checkout. Deducts inventory stock items and registers atomic order log.',
    requiresAuth: 'User',
    defaultBody: '{\n  "customerInfo": {\n    "username": "buyer",\n    "email": "buyer@example.com",\n    "address": "123 Developer Lane, Cyber City",\n    "phone": "+1 555-0199"\n  },\n  "items": [\n    {\n      "productId": "prod_1",\n      "title": "Aura Noise-Cancelling Headphones",\n      "quantity": 1\n    }\n  ],\n  "paymentMethod": "Credit Card"\n}'
  },
  {
    method: 'GET',
    path: '/api/analytics',
    description: 'Admin-only endpoint retrieving real-time revenue stats, category distribution, and weekly trends.',
    requiresAuth: 'Admin'
  },
  {
    method: 'POST',
    path: '/api/products',
    description: 'Admin-only endpoint to add a new custom product with stock, category, price, and descriptive assets.',
    requiresAuth: 'Admin',
    defaultBody: '{\n  "title": "Acoustic Shield Pro",\n  "description": "High fidelity studio audio dampener block",\n  "price": 39,\n  "image": "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=400",\n  "category": "Office",\n  "stock": 15\n}'
  }
];

export default function APIExplorer() {
  const [selectedEndpoint, setSelectedEndpoint] = useState<Endpoint>(ENDPOINTS[0]);
  const [customBody, setCustomBody] = useState<string>(selectedEndpoint.defaultBody || '');
  const [responseStatus, setResponseStatus] = useState<number | null>(null);
  const [responseData, setResponseData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const handleSelectEndpoint = (ep: Endpoint) => {
    setSelectedEndpoint(ep);
    setCustomBody(ep.defaultBody || '');
    setResponseStatus(null);
    setResponseData(null);
  };

  const executeCall = async () => {
    setIsLoading(true);
    setResponseStatus(null);
    setResponseData(null);
    
    // Retrieve correct active authorization token
    const token = localStorage.getItem('ecom_token');
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const options: RequestInit = {
        method: selectedEndpoint.method,
        headers,
      };

      if (selectedEndpoint.method !== 'GET' && selectedEndpoint.method !== 'DELETE' && customBody) {
        options.body = customBody;
      }

      const res = await fetch(selectedEndpoint.path, options);
      setResponseStatus(res.status);
      const data = await res.json();
      setResponseData(data);
    } catch (err: any) {
      setResponseStatus(500);
      setResponseData({ error: 'Network request failed', details: err.message });
    } finally {
      setIsLoading(false);
    }
  };

  const copyResponse = () => {
    if (!responseData) return;
    navigator.clipboard.writeText(JSON.stringify(responseData, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="api_explorer_root">
      {/* Sidebar: Endpoint list */}
      <div className="lg:col-span-5 bg-white border border-slate-100 rounded-2xl p-6 shadow-xs">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 text-lg">Backend API Catalog</h3>
            <p className="text-xs text-slate-500">Live operational REST endpoints</p>
          </div>
        </div>

        <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
          {ENDPOINTS.map((ep, i) => {
            const isSelected = selectedEndpoint.path === ep.path && selectedEndpoint.method === ep.method;
            const methodColors = {
              GET: 'bg-emerald-50 text-emerald-700 border-emerald-200',
              POST: 'bg-indigo-50 text-indigo-700 border-indigo-200',
              PUT: 'bg-amber-50 text-amber-700 border-amber-200',
              DELETE: 'bg-rose-50 text-rose-700 border-rose-200',
            };
            
            return (
              <button
                key={i}
                onClick={() => handleSelectEndpoint(ep)}
                className={`w-full text-left p-4 rounded-xl border transition-all flex flex-col gap-2 ${
                  isSelected 
                    ? 'border-indigo-500 bg-slate-50 shadow-xs' 
                    : 'border-slate-100 hover:border-slate-200 hover:bg-slate-50/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-md border ${methodColors[ep.method]}`}>
                      {ep.method}
                    </span>
                    <span className="font-mono text-xs font-medium text-slate-700">{ep.path}</span>
                  </div>
                  
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                    ep.requiresAuth === 'Admin' 
                      ? 'bg-rose-50 text-rose-600 border border-rose-100' 
                      : ep.requiresAuth === 'User'
                      ? 'bg-amber-50 text-amber-600 border border-amber-100'
                      : 'bg-slate-50 text-slate-500'
                  }`}>
                    {ep.requiresAuth === 'None' ? 'Public' : `${ep.requiresAuth} Auth`}
                  </span>
                </div>
                <p className="text-xs text-slate-500 line-clamp-2">{ep.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Console: Playground & Live Response */}
      <div className="lg:col-span-7 flex flex-col gap-6">
        {/* Endpoint details & Request Constructor */}
        <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-xs flex flex-col gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-md ${
                selectedEndpoint.method === 'GET' ? 'bg-emerald-50 text-emerald-600' : 'bg-indigo-50 text-indigo-600'
              }`}>
                {selectedEndpoint.method}
              </span>
              <h4 className="font-mono text-sm font-semibold text-slate-800">{selectedEndpoint.path}</h4>
            </div>
            <p className="text-xs text-slate-500">{selectedEndpoint.description}</p>
          </div>

          <div className="border-t border-slate-100 my-1"></div>

          {/* Request Header Insight */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2">Request Headers (Sent Automatically)</label>
            <div className="bg-slate-50 p-3 rounded-lg font-mono text-[11px] text-slate-600 border border-slate-100 space-y-1">
              <div>Content-Type: application/json</div>
              {localStorage.getItem('ecom_token') ? (
                <div className="text-indigo-600 font-medium">Authorization: Bearer ecom_jwt_active_token_loaded...</div>
              ) : (
                <div className="text-amber-600 font-medium italic">Authorization: None (Login or register to append Bearer token)</div>
              )}
            </div>
          </div>

          {/* Request Body Payload Editor if POST/PUT */}
          {selectedEndpoint.method !== 'GET' && selectedEndpoint.method !== 'DELETE' && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-2">Request JSON Payload Body</label>
              <textarea
                value={customBody}
                onChange={(e) => setCustomBody(e.target.value)}
                rows={6}
                className="w-full bg-slate-900 text-slate-150 font-mono text-xs p-4 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                style={{ color: '#e2e8f0', fontFamily: 'var(--font-mono)' }}
              />
            </div>
          )}

          <button
            onClick={executeCall}
            disabled={isLoading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3 px-4 rounded-xl font-medium text-xs flex items-center justify-center gap-2 cursor-pointer transition-all disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Processing request...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                Send Request to API
              </>
            )}
          </button>
        </div>

        {/* Live response window */}
        <div className="bg-slate-900 rounded-2xl p-6 shadow-sm flex flex-col gap-3 min-h-[250px]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400">REST API Response Panel</span>
            {responseStatus !== null && (
              <div className="flex items-center gap-3">
                <span className={`text-xs font-mono font-bold px-2.5 py-0.5 rounded-md ${
                  responseStatus >= 200 && responseStatus < 300 
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                    : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                }`}>
                  Status: {responseStatus}
                </span>
                <button
                  onClick={copyResponse}
                  disabled={!responseData}
                  className="p-1 px-2.5 rounded-md hover:bg-slate-800 text-[11px] text-slate-400 hover:text-slate-200 flex items-center gap-1 cursor-pointer transition-all disabled:opacity-50"
                  title="Copy JSON response to clipboard"
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Clipboard className="w-3 h-3" />}
                  {copied ? 'Copied' : 'Copy JSON'}
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 bg-slate-950 rounded-xl p-4 font-mono text-xs overflow-auto border border-slate-800/50 max-h-[250px]">
            {responseData ? (
              <pre className="text-indigo-200 whitespace-pre-wrap">{JSON.stringify(responseData, null, 2)}</pre>
            ) : isLoading ? (
              <div className="h-full flex items-center justify-center text-slate-500 italic">
                Awaiting connection response...
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-600 text-center gap-1 py-8">
                <p>No response generated yet.</p>
                <p className="text-[10px]">Select any method from the catalog and click 'Send Request' to query live data.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
