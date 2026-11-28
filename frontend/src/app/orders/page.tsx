'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ShoppingCart,
  Search,
  Filter,
  Plus,
  ArrowRight,
  AlertTriangle,
  CheckCircle,
  X,
  Trash2,
  RefreshCw,
  Clock,
  Check,
} from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { Order, OrderMetrics, Product, OrderStatus } from '@/lib/types';

function OrdersContent() {
  const searchParams = useSearchParams();
  const initialCreate = searchParams.get('create') === 'true';

  const [orders, setOrders] = useState<Order[]>([]);
  const [metrics, setMetrics] = useState<OrderMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');

  // Available products for order builder
  const [catalog, setCatalog] = useState<Product[]>([]);

  // Create Order Modal State
  const [showCreateModal, setShowCreateModal] = useState(initialCreate);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [orderItems, setOrderItems] = useState<{ productId: string; quantity: number }[]>([
    { productId: '', quantity: 1 },
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [validationTrace, setValidationTrace] = useState<any[]>([]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (selectedStatus && selectedStatus !== 'ALL') params.set('status', selectedStatus);

      const res = await fetch(`/api/orders?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setOrders(data.orders || []);
        setMetrics(data.metrics || null);
      }
    } catch {
      setErrorMessage('Failed to load orders from service');
    } finally {
      setLoading(false);
    }
  };

  const fetchCatalog = async () => {
    try {
      const res = await fetch('/api/inventory');
      const data = await res.json();
      if (data.success) {
        setCatalog(data.products || []);
        if (data.products && data.products.length > 0 && orderItems[0].productId === '') {
          setOrderItems([{ productId: data.products[0].id, quantity: 1 }]);
        }
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchOrders();
    fetchCatalog();
  }, [selectedStatus]);

  const handleAddItemLine = () => {
    const defaultId = catalog[0]?.id || '';
    setOrderItems([...orderItems, { productId: defaultId, quantity: 1 }]);
  };

  const handleRemoveItemLine = (index: number) => {
    if (orderItems.length <= 1) return;
    const next = [...orderItems];
    next.splice(index, 1);
    setOrderItems(next);
  };

  const handleItemChange = (index: number, field: 'productId' | 'quantity', val: any) => {
    const next = [...orderItems];
    next[index] = { ...next[index], [field]: val };
    setOrderItems(next);
  };

  const calculateTotal = () => {
    return orderItems.reduce((sum, item) => {
      const prod = catalog.find((p) => p.id === item.productId);
      return sum + (prod?.price || 0) * (item.quantity || 0);
    }, 0);
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage('');
    setSuccessMessage('');
    setValidationTrace([]);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerEmail,
          shippingAddress,
          notes,
          items: orderItems,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuccessMessage(`Order ${data.order.orderNumber} successfully confirmed! Remote stock deducted via Graftcode.`);
        setShowCreateModal(false);
        setCustomerName('');
        setCustomerEmail('');
        setShippingAddress('');
        fetchOrders();
        fetchCatalog(); // Refresh catalog stock levels
      } else {
        setErrorMessage(data.error || 'Failed to create order');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Network error');
    } finally {
      setSubmitting(false);
    }
  };

  const statuses = ['ALL', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Order Management & Fulfillment
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Distributed order lifecycle, remote stock validation, and automated inventory restorations.
          </p>
        </div>

        <button
          onClick={() => {
            fetchCatalog();
            setShowCreateModal(true);
          }}
          className="inline-flex items-center space-x-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Create New Order</span>
        </button>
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

      {/* Order Metrics Strip */}
      {metrics && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
          <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-2xs">
            <span className="text-xs text-slate-500 font-medium">Total Orders</span>
            <div className="text-xl font-bold text-slate-900">{metrics.totalOrders}</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-2xs">
            <span className="text-xs text-slate-500 font-medium">Revenue</span>
            <div className="text-xl font-bold text-emerald-600">${metrics.totalRevenue.toLocaleString()}</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-2xs">
            <span className="text-xs text-slate-500 font-medium">In Fulfillment</span>
            <div className="text-xl font-bold text-indigo-600">
              {metrics.confirmedOrders + metrics.processingOrders}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-2xs">
            <span className="text-xs text-slate-500 font-medium">Delivered</span>
            <div className="text-xl font-bold text-slate-900">{metrics.deliveredOrders}</div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-3 shadow-2xs">
            <span className="text-xs text-slate-500 font-medium">Cancelled</span>
            <div className="text-xl font-bold text-rose-600">{metrics.cancelledOrders}</div>
          </div>
        </div>
      )}

      {/* Filter Tabs & Search */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
          {/* Status Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
            {statuses.map((st) => (
              <button
                key={st}
                onClick={() => setSelectedStatus(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  selectedStatus === st
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by order # or customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchOrders()}
              className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-hidden"
            />
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 px-4">Order Number</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Order Date</th>
                <th className="py-3 px-4">Items / SKU</th>
                <th className="py-3 px-4">Total Amount</th>
                <th className="py-3 px-4">Lifecycle Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    <div className="flex items-center justify-center space-x-2">
                      <RefreshCw className="h-4 w-4 animate-spin text-indigo-600" />
                      <span>Loading orders from Order Service...</span>
                    </div>
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No orders found.
                  </td>
                </tr>
              ) : (
                orders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-600">
                      <Link href={`/orders/${o.id}`} className="hover:underline">
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{o.customerName}</div>
                      <div className="text-xs text-slate-400">{o.customerEmail}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-500">
                      {new Date(o.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      <span className="font-semibold">{o.totalItems}</span> units ({o.items.length} sku)
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      ${o.totalAmount.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={o.status} type="order" />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        href={`/orders/${o.id}`}
                        className="rounded-md bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE ORDER MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl border border-slate-200 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <ShoppingCart className="h-5 w-5 text-indigo-600" />
                <h3 className="font-bold text-slate-900 text-lg">Create Customer Order</h3>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Customer Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Apex Industrial Systems"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Customer Email *</label>
                  <input
                    type="email"
                    required
                    placeholder="procurement@apexind.com"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Shipping Address</label>
                <input
                  type="text"
                  placeholder="e.g. 500 Technology Parkway, Dock 4, Seattle, WA"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              {/* Order Items Builder */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Order Line Items (Remote Stock Verified)
                  </label>
                  <button
                    type="button"
                    onClick={handleAddItemLine}
                    className="inline-flex items-center space-x-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Item</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {orderItems.map((item, index) => {
                    const prod = catalog.find((p) => p.id === item.productId);
                    const subtotal = prod ? prod.price * item.quantity : 0;
                    const isOutOfStock = prod && prod.quantity <= 0;
                    const isInsufficient = prod && prod.quantity < item.quantity;

                    return (
                      <div
                        key={index}
                        className="flex items-center space-x-3 rounded-lg border border-slate-200 bg-slate-50 p-2.5"
                      >
                        <div className="flex-1">
                          <select
                            value={item.productId}
                            onChange={(e) => handleItemChange(index, 'productId', e.target.value)}
                            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-hidden"
                          >
                            {catalog.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} (${p.price.toFixed(2)}) — {p.quantity} avail
                              </option>
                            ))}
                          </select>
                          {isInsufficient && (
                            <p className="text-[11px] font-semibold text-rose-600 mt-1">
                              Warning: Only {prod?.quantity} units in stock. Remote check will reject.
                            </p>
                          )}
                        </div>

                        <div className="w-24">
                          <input
                            type="number"
                            min={1}
                            max={prod?.quantity || 999}
                            required
                            value={item.quantity}
                            onChange={(e) =>
                              handleItemChange(index, 'quantity', Math.max(1, Number(e.target.value)))
                            }
                            className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-mono font-bold text-center focus:border-indigo-500 focus:outline-hidden"
                          />
                        </div>

                        <div className="w-24 text-right font-mono font-semibold text-slate-900 text-xs">
                          ${subtotal.toFixed(2)}
                        </div>

                        {orderItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveItemLine(index)}
                            className="text-slate-400 hover:text-rose-600 p-1"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Total Bar */}
                <div className="flex items-center justify-between rounded-lg bg-indigo-50/70 p-3 border border-indigo-100 text-sm">
                  <span className="font-semibold text-indigo-900">Total Calculated Order Value:</span>
                  <span className="font-extrabold font-mono text-indigo-900 text-lg">
                    ${calculateTotal().toFixed(2)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Order Notes (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Rush delivery, dock entrance instructions"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || calculateTotal() === 0}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 shadow-xs disabled:opacity-50"
                >
                  {submitting ? 'Validating & Deducting...' : 'Confirm Order via Graftcode'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrdersPage() {
  return (
    <React.Suspense fallback={<div className="p-8 text-center text-slate-500 font-mono text-xs">Loading orders module...</div>}>
      <OrdersContent />
    </React.Suspense>
  );
}
