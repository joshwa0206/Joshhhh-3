/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { X, ShieldCheck, Truck, RotateCcw, Star, Plus, Minus, Check } from 'lucide-react';
import { Product } from '../types';
import { motion } from 'motion/react';

interface ProductDetailsModalProps {
  product: Product;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
}

export default function ProductDetailsModal({ product, onClose, onAddToCart }: ProductDetailsModalProps) {
  const [quantity, setQuantity] = useState<number>(1);
  const [addedMessage, setAddedMessage] = useState<boolean>(false);

  const increment = () => {
    if (quantity < product.stock) {
      setQuantity(q => q + 1);
    }
  };

  const decrement = () => {
    if (quantity > 1) {
      setQuantity(q => q - 1);
    }
  };

  const handleAddToCart = () => {
    onAddToCart(product, quantity);
    setAddedMessage(true);
    setTimeout(() => {
      setAddedMessage(false);
    }, 2000);
  };

  // Static mock interactive reviews to make product page extremely authentic and beautiful
  const mockupReviews = [
    { author: 'Marcus V.', rating: 5, date: '2 weeks ago', comment: 'Absolutely outstanding quality! Exceeded my expectations.' },
    { author: 'Sarah L.', rating: 4, date: '1 month ago', comment: 'Very beautiful design. Works seamlessly with my daily setup.' }
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-md" id="product_modal_container">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col md:flex-row relative"
        id="product_modal_box"
      >
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-700 rounded-full cursor-pointer transition-all border border-slate-100"
          title="Close details"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left pane: Image & Showcase */}
        <div className="md:w-1/2 bg-slate-50 p-6 md:p-8 flex items-center justify-center border-r border-slate-50">
          <div className="w-full h-80 md:h-[450px] relative rounded-2xl overflow-hidden shadow-xs bg-white flex items-center justify-center">
            <img 
              src={product.image} 
              alt={product.title} 
              className="w-full h-full object-cover transition-all hover:scale-105 duration-700" 
            />
            <span className="absolute top-4 left-4 bg-white/90 backdrop-blur-xs text-xs font-semibold px-3 py-1 rounded-full border border-slate-100 text-slate-700">
              {product.category}
            </span>
          </div>
        </div>

        {/* Right pane: Core Details Form */}
        <div className="md:w-1/2 p-6 md:p-8 overflow-y-auto max-h-[90vh] flex flex-col gap-6">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-slate-800 leading-tight mb-2">{product.title}</h2>
            <div className="flex items-center gap-2 mb-3">
              <div className="flex items-center text-amber-400">
                <Star className="w-4 h-4 fill-amber-400" />
                <span className="text-xs font-semibold text-slate-755 ml-1">{product.rating}</span>
              </div>
              <span className="text-slate-300">•</span>
              <span className="text-xs text-slate-500">2 Verified Purchases</span>
            </div>
            
            <div className="text-2xl font-bold text-indigo-600">${product.price}</div>
          </div>

          <div className="border-t border-slate-100"></div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Description</h4>
            <p className="text-xs text-slate-600 leading-relaxed">{product.description}</p>
          </div>

          <div className="space-y-2 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
            <div className="flex items-center gap-2.5 text-xs text-slate-600">
              <ShieldCheck className="w-4 h-4 text-emerald-500 flex-shrink-0" />
              <span>Full 2-Year Manufacturer Warranty</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-slate-600">
              <Truck className="w-4 h-4 text-indigo-500 flex-shrink-0" />
              <span>Complimentary insured shipping on final orders</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-slate-600">
              <RotateCcw className="w-4 h-4 text-slate-500 flex-shrink-0" />
              <span>Hassle-free 30 day refund/returns program</span>
            </div>
          </div>

          {/* Interactive Buy Panel */}
          <div className="mt-auto flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Inventory Status</span>
              {product.stock > 0 ? (
                <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100">
                  {product.stock} units remaining
                </span>
              ) : (
                <span className="text-xs font-semibold text-rose-600 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-100">
                  Out of stock
                </span>
              )}
            </div>

            {product.stock > 0 && (
              <div className="flex items-center gap-4">
                <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50">
                  <button 
                    onClick={decrement}
                    className="p-3 text-slate-500 hover:text-slate-800 disabled:opacity-50 cursor-pointer"
                    disabled={quantity <= 1}
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-8 text-center text-xs font-semibold text-slate-800">{quantity}</span>
                  <button 
                    onClick={increment}
                    className="p-3 text-slate-500 hover:text-slate-800 disabled:opacity-50 cursor-pointer"
                    disabled={quantity >= product.stock}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button 
                  onClick={handleAddToCart}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs py-3.5 px-6 rounded-xl cursor-pointer transition-all shadow-md shadow-indigo-100 flex items-center justify-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  Add Quantity to Shopping Cart
                </button>
              </div>
            )}
            
            {addedMessage && (
              <p className="text-center text-xs text-emerald-600 font-medium">
                Successfully registered and appended items into the local shopping session.
              </p>
            )}
          </div>

          {/* Customer Reviews Section */}
          <div className="border-t border-slate-110 pt-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Customer Experiences</h4>
            <div className="space-y-3">
              {mockupReviews.map((rev, i) => (
                <div key={i} className="text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-700">{rev.author}</span>
                    <span className="text-slate-400 text-[10px]">{rev.date}</span>
                  </div>
                  <div className="flex text-amber-400">
                    {Array.from({ length: rev.rating }).map((_, rIdx) => (
                      <Star key={rIdx} className="w-2.5 h-2.5 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-slate-500 italic">"{rev.comment}"</p>
                </div>
              ))}
            </div>
          </div>

        </div>
      </motion.div>
    </div>
  );
}
