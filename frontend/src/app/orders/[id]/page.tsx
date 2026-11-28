'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ShoppingCart,
  Calendar,
  User,
  Mail,
  MapPin,
  Clock,
  CheckCircle,
  AlertTriangle,
  XCircle,
  ChevronRight,
  RefreshCw,
  X,
  RotateCcw,
} from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import { Order, OrderStatus } from '@/lib/types';

export default function OrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [rpcTrace, setRpcTrace] = useState<any[]>([]);

  // Cancel Modal State
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('Customer changed delivery schedule');
  const [submitting, setSubmitting] = useState(false);

  const fetchOrder = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/orders/${id}`);
      const data = await res.json();
      if (data.success) {
        setOrder(data.order);
      } else {
        setError(data.error || 'Order not found');
      }
    } catch {
      setError('Failed to load order');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchOrder();
  }, [id]);

  const handleUpdateStatus = async (nextStatus: OrderStatus) => {
    try {
      setSubmitting(true);
      const res = await fetch(`/api/orders/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setOrder(data.order);
        setMessage(`Order status updated to ${nextStatus}`);
      } else {
        setError(data.error || 'Failed to update status');
      }
    } catch {
      setError('Network error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError('');
      setMessage('');
      const res = await fetch(`/api/orders/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: cancelReason }),
      });
      const data = await res.json();
      if (data.success) {
        setMessage(data.cancellation?.message || 'Order successfully cancelled and stock restored to inventory.');
        setRpcTrace(data.rpcTrace || []);
        setShowCancelModal(false);
        fetchOrder();
      } else {
        setError(data.error || 'Failed to cancel order');
      }
    } catch {
      setError('Network error');
    } finally {
      setSubmitting(false);
    }
  };

  const getNextStatus = (current: OrderStatus): OrderStatus | null => {
    switch (current) {
      case 'CONFIRMED':
        return 'PROCESSING';
      case 'PROCESSING':
        return 'SHIPPED';
      case 'SHIPPED':
        return 'DELIVERED';
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center space-x-2 text-slate-500">
        <RefreshCw className="h-5 w-5 animate-spin text-indigo-600" />
        <span>Loading order details from Order Service...</span>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-rose-500 mb-2" />
        <h3 className="text-lg font-bold text-rose-900">Error Loading Order</h3>
        <p className="mt-1 text-sm text-rose-700">{error || 'Order not found'}</p>
        <Link
          href="/orders"
          className="mt-4 inline-flex items-center space-x-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-700 border border-slate-300"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Orders</span>
        </Link>
      </div>
    );
  }

  const nextStatus = getNextStatus(order.status);
  const steps: OrderStatus[] = ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED'];
  const currentStepIndex = steps.indexOf(order.status);

  return (
    <div className="space-y-6">
      {/* Back Link & Header */}
      <div>
        <Link
          href="/orders"
          className="inline-flex items-center space-x-1 text-xs font-semibold text-slate-500 hover:text-slate-800 mb-3"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Orders</span>
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="flex items-start space-x-3">
            <div className="rounded-xl bg-indigo-50 border border-indigo-100 p-3 text-indigo-600 mt-1">
              <ShoppingCart className="h-7 w-7" />
            </div>
            <div>
              <div className="flex items-center space-x-3">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-mono">
                  {order.orderNumber}
                </h1>
                <StatusBadge status={order.status} type="order" />
              </div>
              <div className="mt-1 flex items-center space-x-3 text-xs text-slate-500">
                <span>Customer: <strong>{order.customerName}</strong></span>
                <span>•</span>
                <span>Created: {new Date(order.createdAt).toLocaleString()}</span>
                <span>•</span>
                <span>{order.totalItems} Units ({order.items.length} Line items)</span>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            {nextStatus && (
              <button
                onClick={() => handleUpdateStatus(nextStatus)}
                disabled={submitting}
                className="inline-flex items-center space-x-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors disabled:opacity-50"
              >
                <span>Advance to {nextStatus}</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            )}

            {order.status !== 'CANCELLED' && order.status !== 'DELIVERED' && (
              <button
                onClick={() => setShowCancelModal(true)}
                className="inline-flex items-center space-x-2 rounded-lg border border-rose-300 bg-white px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Cancel & Restore Stock</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Notifications */}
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

      {/* RPC Trace Panel (shows if cancellation happened) */}
      {rpcTrace.length > 0 && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-900 flex items-center space-x-2">
            <span>Live Remote RPC Trace via Graftcode</span>
          </h4>
          <div className="space-y-1.5">
            {rpcTrace.map((trace, idx) => (
              <div key={idx} className="flex items-center justify-between text-xs font-mono text-slate-700 bg-white p-2 rounded border border-indigo-100">
                <span>{trace.step}</span>
                <span className="font-semibold text-emerald-600">{trace.latencyMs} ms ({trace.status})</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Order Progress Stepper */}
      {order.status !== 'CANCELLED' ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-4">
            Fulfillment Progress
          </h3>
          <div className="grid grid-cols-4 gap-2 relative">
            {steps.map((st, idx) => {
              const isPast = idx < currentStepIndex;
              const isCurrent = idx === currentStepIndex;

              return (
                <div key={st} className="flex flex-col items-center text-center">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold mb-2 transition-colors ${
                      isPast
                        ? 'bg-emerald-600 text-white'
                        : isCurrent
                        ? 'bg-indigo-600 text-white ring-4 ring-indigo-100'
                        : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {isPast ? '✓' : idx + 1}
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      isCurrent ? 'text-indigo-900' : isPast ? 'text-slate-800' : 'text-slate-400'
                    }`}
                  >
                    {st}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-4 flex items-center space-x-3 text-sm text-rose-800">
          <XCircle className="h-6 w-6 text-rose-600 flex-shrink-0" />
          <div>
            <div className="font-bold">This order was cancelled.</div>
            <div className="text-xs text-rose-600 mt-0.5">
              All reserved product quantities were restored to Inventory Service via remote Graftcode RPC.
            </div>
          </div>
        </div>
      )}

      {/* Two Column Grid: Items Table & Customer Info */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Ordered Items Table (2 cols) */}
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">Ordered Line Items</h3>
            <span className="text-xs text-slate-500">{order.items.length} items</span>
          </div>

          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-2.5 px-4">Product Name</th>
                <th className="py-2.5 px-4">Unit Price</th>
                <th className="py-2.5 px-4">Quantity</th>
                <th className="py-2.5 px-4 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {order.items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/50">
                  <td className="py-3 px-4">
                    <Link
                      href={`/inventory/${item.productId}`}
                      className="font-medium text-indigo-600 hover:underline"
                    >
                      {item.productName}
                    </Link>
                    <div className="text-[11px] font-mono text-slate-400">ID: {item.productId}</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-700">${item.unitPrice.toFixed(2)}</td>
                  <td className="py-3 px-4 font-bold text-slate-900">{item.quantity}</td>
                  <td className="py-3 px-4 font-mono font-bold text-slate-900 text-right">
                    ${item.subtotal.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-slate-200 bg-slate-50/50 text-sm">
              <tr>
                <td colSpan={3} className="py-3 px-4 font-bold text-slate-700 text-right">
                  Total Order Value:
                </td>
                <td className="py-3 px-4 font-mono font-extrabold text-slate-900 text-right text-base">
                  ${order.totalAmount.toFixed(2)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Customer & Shipping Summary (1 col) */}
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <h3 className="font-semibold text-slate-900 border-b border-slate-100 pb-2">
              Customer Details
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-start space-x-2.5">
                <User className="h-4 w-4 text-slate-400 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-800">{order.customerName}</div>
                  <div className="text-xs text-slate-500">Corporate Account</div>
                </div>
              </div>
              <div className="flex items-center space-x-2.5">
                <Mail className="h-4 w-4 text-slate-400" />
                <span className="text-xs font-mono text-slate-700">{order.customerEmail}</span>
              </div>
              <div className="flex items-start space-x-2.5">
                <MapPin className="h-4 w-4 text-slate-400 mt-0.5" />
                <div className="text-xs text-slate-700 leading-relaxed">{order.shippingAddress}</div>
              </div>
            </div>

            {order.notes && (
              <div className="pt-3 border-t border-slate-100">
                <span className="text-xs font-semibold text-slate-500">Order Notes:</span>
                <p className="mt-1 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                  {order.notes}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CANCEL ORDER MODAL */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-slate-200">
            <div className="flex items-center space-x-2 text-rose-700 border-b border-slate-100 pb-3">
              <RotateCcw className="h-5 w-5" />
              <h3 className="font-bold text-slate-900 text-lg">Cancel Order & Restore Stock</h3>
            </div>

            <form onSubmit={handleCancelOrder} className="mt-4 space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">
                Cancelling order <strong className="font-mono text-slate-900">{order.orderNumber}</strong> will trigger an automated Graftcode RPC to Inventory Service, restoring all {order.totalItems} units back into available warehouse inventory.
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Cancellation Reason *</label>
                <input
                  type="text"
                  required
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-rose-500 focus:outline-hidden"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCancelModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Keep Order Active
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 shadow-xs"
                >
                  {submitting ? 'Restoring Stock...' : 'Confirm Cancellation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
