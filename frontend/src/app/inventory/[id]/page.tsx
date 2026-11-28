'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Package,
  Calendar,
  MapPin,
  Tag,
  DollarSign,
  Layers,
  History,
  AlertTriangle,
  CheckCircle,
  Plus,
  Minus,
  RefreshCw,
  X,
} from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { Product, InventoryTransaction } from '@/lib/types';

export default function ProductDetailPage() {
  const params = useParams();
  const id = params?.id as string;

  const [product, setProduct] = useState<Product | null>(null);
  const [transactions, setTransactions] = useState<InventoryTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [adjustDelta, setAdjustDelta] = useState(10);
  const [adjustReason, setAdjustReason] = useState('Restock Shipment Received');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const fetchDetail = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/inventory/${id}`);
      const data = await res.json();
      if (data.success) {
        setProduct(data.product);
        setTransactions(data.transactions || []);
      } else {
        setError(data.error || 'Product not found');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load product');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchDetail();
  }, [id]);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setSubmitting(true);
    setMessage('');
    try {
      const res = await fetch('/api/inventory', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          delta: adjustDelta,
          reason: adjustReason,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setMessage(`Stock updated! New quantity: ${data.product.quantity}`);
        setShowAdjustModal(false);
        fetchDetail();
      } else {
        setError(data.error || 'Failed to update stock');
      }
    } catch (err: any) {
      setError(err.message || 'Network error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center space-x-2 text-slate-500">
        <RefreshCw className="h-5 w-5 animate-spin text-indigo-600" />
        <span>Loading product details from Inventory Service...</span>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-rose-500 mb-2" />
        <h3 className="text-lg font-bold text-rose-900">Error Loading Product</h3>
        <p className="mt-1 text-sm text-rose-700">{error || 'Product not found'}</p>
        <Link
          href="/inventory"
          className="mt-4 inline-flex items-center space-x-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-700 border border-slate-300"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Catalog</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back Link & Header */}
      <div>
        <Link
          href="/inventory"
          className="inline-flex items-center space-x-1 text-xs font-semibold text-slate-500 hover:text-slate-800 mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Inventory</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="flex items-start space-x-3">
            <div className="rounded-xl bg-indigo-50 border border-indigo-100 p-3 text-indigo-600 mt-1">
              <Package className="h-7 w-7" />
            </div>
            <div>
              <div className="flex items-center space-x-3">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">{product.name}</h1>
                <StatusBadge status={product.status} type="product" />
              </div>
              <div className="mt-1 flex items-center space-x-3 text-xs text-slate-500">
                <span className="font-mono font-medium text-slate-700">{product.sku}</span>
                <span>•</span>
                <span>Category: {product.category}</span>
                <span>•</span>
                <span>Location: {product.location}</span>
              </div>
            </div>
          </div>

          <button
            onClick={() => setShowAdjustModal(true)}
            className="inline-flex items-center space-x-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Adjust Stock</span>
          </button>
        </div>
      </div>

      {message && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle className="h-5 w-5 text-emerald-600" />
            <span>{message}</span>
          </div>
          <button onClick={() => setMessage('')} className="text-emerald-600 hover:text-emerald-800">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Product Spec Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Available Stock</span>
          <div className="mt-2 flex items-baseline space-x-2">
            <span className="text-3xl font-extrabold text-slate-900">{product.quantity}</span>
            <span className="text-xs text-slate-400">units</span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            Min threshold: <strong>{product.minStockThreshold}</strong>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Unit Price</span>
          <div className="mt-2 text-3xl font-extrabold text-slate-900">${product.price.toFixed(2)}</div>
          <div className="mt-2 text-xs text-slate-500">
            Total Asset Value: <strong>${(product.quantity * product.price).toFixed(2)}</strong>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Warehouse Bin</span>
          <div className="mt-2 text-xl font-bold font-mono text-slate-800">{product.location}</div>
          <div className="mt-2 text-xs text-slate-500">Primary fulfillment zone</div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Service Record</span>
          <div className="mt-2 text-xs font-mono text-slate-700 truncate">ID: {product.id}</div>
          <div className="mt-2 text-xs text-slate-500">
            Updated: {new Date(product.updatedAt).toLocaleDateString()}
          </div>
        </div>
      </div>

      {/* Description Panel */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="font-semibold text-slate-900 mb-2">Technical Description</h3>
        <p className="text-sm text-slate-600 leading-relaxed">{product.description || 'No description provided.'}</p>
      </div>

      {/* Transaction History Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <History className="h-5 w-5 text-indigo-600" />
            <h3 className="font-semibold text-slate-900">Inventory Transaction Ledger</h3>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            {transactions.length} recorded events
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-2.5 px-4">Timestamp</th>
                <th className="py-2.5 px-4">Transaction Reason</th>
                <th className="py-2.5 px-4">Delta</th>
                <th className="py-2.5 px-4">Previous Stock</th>
                <th className="py-2.5 px-4">New Stock</th>
                <th className="py-2.5 px-4">Reference ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    No transactions recorded yet.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4 font-mono text-xs text-slate-500">
                      {new Date(tx.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">{tx.reason}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center font-bold font-mono px-2 py-0.5 rounded text-xs ${
                          tx.delta > 0
                            ? 'bg-emerald-50 text-emerald-700'
                            : tx.delta < 0
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {tx.delta > 0 ? `+${tx.delta}` : tx.delta}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-600">{tx.quantityBefore}</td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">{tx.quantityAfter}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-400">
                      {tx.referenceId || 'N/A'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADJUST INVENTORY MODAL */}
      {showAdjustModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-lg">Adjust Stock</h3>
                <p className="text-xs text-slate-500 font-mono">{product.sku}</p>
              </div>
              <button
                onClick={() => setShowAdjustModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAdjust} className="mt-4 space-y-4">
              <div className="rounded-lg bg-slate-50 p-3 border border-slate-200 text-sm">
                <div className="font-semibold text-slate-900">{product.name}</div>
                <div className="mt-1 flex justify-between text-xs text-slate-600">
                  <span>Current: <strong>{product.quantity} units</strong></span>
                  <span>Min Threshold: <strong>{product.minStockThreshold}</strong></span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Quantity Delta (+ to restock, - to deduct) *
                </label>
                <input
                  type="number"
                  required
                  value={adjustDelta}
                  onChange={(e) => setAdjustDelta(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-hidden font-mono text-base font-bold"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Resulting Stock: <strong>{product.quantity + adjustDelta} units</strong>
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Reason *</label>
                <input
                  type="text"
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAdjustModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || adjustDelta === 0}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 shadow-xs disabled:opacity-50"
                >
                  {submitting ? 'Applying...' : 'Apply Stock Delta'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
