'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Package,
  Search,
  Filter,
  Plus,
  ArrowUpDown,
  AlertTriangle,
  CheckCircle,
  ExternalLink,
  X,
  RefreshCw,
} from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { Product, InventorySummary } from '@/lib/types';

function InventoryContent() {
  const searchParams = useSearchParams();
  const initialLowStock = searchParams.get('lowStockOnly') === 'true';
  const initialRegister = searchParams.get('register') === 'true';

  const [products, setProducts] = useState<Product[]>([]);
  const [summary, setSummary] = useState<InventorySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [lowStockOnly, setLowStockOnly] = useState(initialLowStock);

  // Modals
  const [showRegisterModal, setShowRegisterModal] = useState(initialRegister);
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [adjustDelta, setAdjustDelta] = useState<number>(0);
  const [adjustReason, setAdjustReason] = useState('Manual Stock Adjustment');

  // Register Form State
  const [formSku, setFormSku] = useState('');
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formCat, setFormCat] = useState('Networking');
  const [formPrice, setFormPrice] = useState(99.99);
  const [formQty, setFormQty] = useState(20);
  const [formMinThreshold, setFormMinThreshold] = useState(5);
  const [formLocation, setFormLocation] = useState('Aisle 1, Bay A-01');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (category && category !== 'All') params.set('category', category);
      if (lowStockOnly) params.set('lowStockOnly', 'true');

      const res = await fetch(`/api/inventory?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setProducts(data.products || []);
        setSummary(data.summary || null);
      }
    } catch (err: any) {
      setErrorMessage('Failed to load inventory from service');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [category, lowStockOnly]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchProducts();
  };

  const handleRegisterProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sku: formSku,
          name: formName,
          description: formDesc,
          category: formCat,
          price: Number(formPrice),
          quantity: Number(formQty),
          minStockThreshold: Number(formMinThreshold),
          location: formLocation,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage(`Product ${formName} (${formSku}) registered successfully!`);
        setShowRegisterModal(false);
        // Reset form
        setFormSku('');
        setFormName('');
        setFormDesc('');
        fetchProducts();
      } else {
        setErrorMessage(data.error || 'Failed to register product');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Network error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdjustInventory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      const res = await fetch('/api/inventory', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: selectedProduct.id,
          delta: adjustDelta,
          reason: adjustReason,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage(`Stock updated for ${selectedProduct.name}: new quantity ${data.product.quantity}`);
        setShowAdjustModal(false);
        fetchProducts();
      } else {
        setErrorMessage(data.error || 'Failed to adjust stock');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Network error');
    } finally {
      setSubmitting(false);
    }
  };

  const openAdjust = (prod: Product) => {
    setSelectedProduct(prod);
    setAdjustDelta(0);
    setAdjustReason('Manual Restock');
    setShowAdjustModal(true);
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Inventory Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time catalog stock control, transactional adjustments, and threshold alerts.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => setShowRegisterModal(true)}
            className="inline-flex items-center space-x-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Register Product</span>
          </button>
        </div>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle className="h-5 w-5 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage('')} className="text-emerald-600 hover:text-emerald-800">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      {errorMessage && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="h-5 w-5 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage('')} className="text-rose-600 hover:text-rose-800">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Summary KPI Strip */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-2xs">
            <span className="text-xs text-slate-500 font-medium">Total Catalog</span>
            <div className="text-xl font-bold text-slate-900">{summary.totalProducts} Products</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-2xs">
            <span className="text-xs text-slate-500 font-medium">Total Inventory</span>
            <div className="text-xl font-bold text-slate-900">{summary.totalStockUnits.toLocaleString()} Units</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-2xs">
            <span className="text-xs text-slate-500 font-medium">Valuation</span>
            <div className="text-xl font-bold text-emerald-600">${summary.totalInventoryValue.toLocaleString()}</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-2xs">
            <span className="text-xs text-slate-500 font-medium">Low / Zero Stock</span>
            <div className="text-xl font-bold text-amber-600">
              {summary.lowStockCount + summary.outOfStockCount} Items
            </div>
          </div>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by SKU, name or details..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-hidden"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <div className="flex items-center space-x-2">
              <Filter className="h-4 w-4 text-slate-400" />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-lg border border-slate-300 py-1.5 px-3 text-sm focus:border-indigo-500 focus:outline-hidden bg-white"
              >
                <option value="All">All Categories</option>
                <option value="Networking">Networking</option>
                <option value="Hardware">Hardware</option>
                <option value="Sensors">Sensors</option>
                <option value="Electronics">Electronics</option>
                <option value="Power">Power</option>
                <option value="Cabling">Cabling</option>
                <option value="Supplies">Supplies</option>
              </select>
            </div>

            <label className="flex items-center space-x-2 text-sm text-slate-700 select-none cursor-pointer">
              <input
                type="checkbox"
                checked={lowStockOnly}
                onChange={(e) => setLowStockOnly(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
              />
              <span className="font-medium text-amber-700">Low stock only</span>
            </label>

            <button
              type="submit"
              className="rounded-lg bg-slate-100 hover:bg-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-700 transition-colors"
            >
              Filter
            </button>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('All');
                setLowStockOnly(false);
                fetchProducts();
              }}
              title="Reset Filters"
              className="p-1.5 text-slate-400 hover:text-slate-600"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>

      {/* Products Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 px-4">SKU / Code</th>
                <th className="py-3 px-4">Product Name</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Warehouse Location</th>
                <th className="py-3 px-4">Unit Price</th>
                <th className="py-3 px-4">Available Stock</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    <div className="flex items-center justify-center space-x-2">
                      <RefreshCw className="h-4 w-4 animate-spin text-indigo-600" />
                      <span>Loading products from Inventory Service...</span>
                    </div>
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    No products found matching query.
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-medium text-slate-900">
                      {p.sku}
                    </td>
                    <td className="py-3.5 px-4">
                      <Link
                        href={`/inventory/${p.id}`}
                        className="font-medium text-indigo-600 hover:text-indigo-800 hover:underline"
                      >
                        {p.name}
                      </Link>
                      <div className="text-xs text-slate-400 line-clamp-1">{p.description}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{p.category}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-500">{p.location}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      ${p.price.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-baseline space-x-1.5">
                        <span className="font-bold text-slate-900 text-base">{p.quantity}</span>
                        <span className="text-xs text-slate-400">/ min {p.minStockThreshold}</span>
                      </div>
                      {/* Threshold visual indicator */}
                      <div className="w-24 h-1.5 bg-slate-100 rounded-full mt-1 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            p.quantity === 0
                              ? 'bg-rose-500'
                              : p.quantity <= p.minStockThreshold
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                          style={{
                            width: `${Math.min(100, (p.quantity / (p.minStockThreshold * 2 || 10)) * 100)}%`,
                          }}
                        />
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={p.status} type="product" />
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        onClick={() => openAdjust(p)}
                        className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                      >
                        Adjust
                      </button>
                      <Link
                        href={`/inventory/${p.id}`}
                        className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
                      >
                        Detail
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* REGISTER PRODUCT MODAL */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <Package className="h-5 w-5 text-indigo-600" />
                <h3 className="font-bold text-slate-900 text-lg">Register New Product</h3>
              </div>
              <button
                onClick={() => setShowRegisterModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleRegisterProduct} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">SKU Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. SKU-SRV-100"
                    value={formSku}
                    onChange={(e) => setFormSku(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-hidden font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={formCat}
                    onChange={(e) => setFormCat(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-hidden bg-white"
                  >
                    <option value="Networking">Networking</option>
                    <option value="Hardware">Hardware</option>
                    <option value="Sensors">Sensors</option>
                    <option value="Electronics">Electronics</option>
                    <option value="Power">Power</option>
                    <option value="Cabling">Cabling</option>
                    <option value="Supplies">Supplies</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Industrial Edge Server Node"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Hardware specifications, voltage, compatibility..."
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Price ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formPrice}
                    onChange={(e) => setFormPrice(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-hidden font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Qty *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={formQty}
                    onChange={(e) => setFormQty(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-hidden font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Min Threshold *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={formMinThreshold}
                    onChange={(e) => setFormMinThreshold(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-hidden font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Warehouse Location</label>
                <input
                  type="text"
                  placeholder="e.g. Aisle 3, Shelf C-02"
                  value={formLocation}
                  onChange={(e) => setFormLocation(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 shadow-xs"
                >
                  {submitting ? 'Registering...' : 'Register in Catalog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADJUST INVENTORY MODAL */}
      {showAdjustModal && selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-lg">Adjust Product Stock</h3>
                <p className="text-xs text-slate-500 font-mono">{selectedProduct.sku}</p>
              </div>
              <button
                onClick={() => setShowAdjustModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAdjustInventory} className="mt-4 space-y-4">
              <div className="rounded-lg bg-slate-50 p-3 border border-slate-200 text-sm">
                <div className="font-semibold text-slate-900">{selectedProduct.name}</div>
                <div className="mt-1 flex justify-between text-xs text-slate-600">
                  <span>Current Available: <strong>{selectedProduct.quantity} units</strong></span>
                  <span>Min Threshold: <strong>{selectedProduct.minStockThreshold}</strong></span>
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
                  Resulting Stock: <strong>{selectedProduct.quantity + adjustDelta} units</strong>
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Adjustment Reason *</label>
                <select
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-hidden bg-white"
                >
                  <option value="Manual Restock">Manual Restock / Shipment Received</option>
                  <option value="Inventory Audit Count">Inventory Audit Count Adjustment</option>
                  <option value="Damaged / Scrap">Damaged / Scrap Write-off</option>
                  <option value="Internal Transfer">Internal Transfer</option>
                  <option value="Return to Vendor">Return to Vendor</option>
                </select>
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

export default function InventoryPage() {
  return (
    <React.Suspense fallback={<div className="p-8 text-center text-slate-500 font-mono text-xs">Loading inventory catalog...</div>}>
      <InventoryContent />
    </React.Suspense>
  );
}
