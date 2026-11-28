import React from 'react';
import Link from 'next/link';
import {
  Package,
  ShoppingCart,
  DollarSign,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  Server,
  Activity,
  Layers,
  PlusCircle,
  BarChart2,
} from 'lucide-react';
import MetricCard from '@/components/MetricCard';
import StatusBadge from '@/components/StatusBadge';
import LowStockBanner from '@/components/LowStockBanner';
import { InventoryClient, OrderClient, AnalyticsClient, MonitoringClient } from '@/lib/services';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const [summary, orderMetrics, alerts, recentOrders, gateways] = await Promise.all([
    Promise.resolve(InventoryClient.getSummary()),
    Promise.resolve(OrderClient.getMetrics()),
    Promise.resolve(InventoryClient.getLowStockAlerts()),
    Promise.resolve(OrderClient.getOrders({ limit: 5 })),
    MonitoringClient.checkGateways(),
  ]);

  const onlineGateways = gateways.filter((g) => g.status === 'ONLINE').length;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Enterprise Distributed Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time multi-service telemetry connecting Inventory, Order, and Analytics services through Graftcode.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <Link
            href="/orders?create=true"
            className="inline-flex items-center space-x-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 transition-colors"
          >
            <PlusCircle className="h-4 w-4" />
            <span>Create Order</span>
          </Link>
          <Link
            href="/inventory?register=true"
            className="inline-flex items-center space-x-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-xs hover:bg-slate-50 transition-colors"
          >
            <Package className="h-4 w-4 text-slate-500" />
            <span>Register Product</span>
          </Link>
        </div>
      </div>

      {/* Low Stock Warning Banner */}
      <LowStockBanner alerts={alerts} />

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <MetricCard
          title="Total Products"
          value={summary.totalProducts}
          subtitle={`${summary.totalStockUnits.toLocaleString()} units in inventory`}
          icon={Package}
          accentColor="indigo"
          trend="+8% this mo"
        />
        <MetricCard
          title="Inventory Valuation"
          value={`$${summary.totalInventoryValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          subtitle="At current cost basis"
          icon={DollarSign}
          accentColor="emerald"
          trend="+12% YoY"
        />
        <MetricCard
          title="Total Orders"
          value={orderMetrics.totalOrders}
          subtitle={`$${orderMetrics.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })} confirmed`}
          icon={ShoppingCart}
          accentColor="blue"
          trend={`${orderMetrics.confirmedOrders + orderMetrics.processingOrders} active`}
        />
        <MetricCard
          title="Low Stock Deficit"
          value={alerts.length}
          subtitle={`${summary.outOfStockCount} zero stock, ${summary.lowStockCount} below threshold`}
          icon={AlertTriangle}
          accentColor={alerts.length > 0 ? 'amber' : 'emerald'}
          trend={alerts.length > 0 ? 'Requires Action' : 'Optimal'}
          trendPositive={alerts.length === 0}
        />
      </div>

      {/* Service Gateway Health Cards */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2.5">
            <Server className="h-5 w-5 text-indigo-600" />
            <h3 className="font-semibold text-slate-900">Graftcode Gateway Cluster Status</h3>
          </div>
          <Link
            href="/architecture"
            className="flex items-center space-x-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
          >
            <span>View Architecture</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {gateways.map((gw) => (
            <div
              key={gw.name}
              className="rounded-lg border border-slate-200 bg-slate-50/50 p-3.5 flex items-start justify-between"
            >
              <div>
                <div className="flex items-center space-x-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      gw.status === 'ONLINE' ? 'bg-emerald-500' : 'bg-rose-500'
                    }`}
                  />
                  <h4 className="text-sm font-semibold text-slate-900">{gw.name}</h4>
                </div>
                <p className="mt-1 font-mono text-xs text-slate-500">
                  Port: <span className="font-semibold text-slate-700">{gw.port}</span> | {gw.wsUrl}
                </p>
                <div className="mt-2 flex items-center space-x-2 text-[11px] text-slate-400">
                  <span>Graftcode Vision:</span>
                  <a
                    href={gw.visionUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-indigo-600 hover:underline"
                  >
                    /GV
                  </a>
                  <span>|</span>
                  <span>MCP:</span>
                  <span className="font-mono text-slate-600">/mcp</span>
                </div>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wider ${
                  gw.status === 'ONLINE'
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    : 'bg-rose-100 text-rose-800 border border-rose-200'
                }`}
              >
                {gw.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Main Two-Column Grid: Recent Orders & Stock Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Orders Table (2 cols) */}
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-slate-900">Recent Customer Orders</h3>
              <p className="text-xs text-slate-500">
                Created through Order Service with remote inventory deduction via Graftcode
              </p>
            </div>
            <Link
              href="/orders"
              className="flex items-center space-x-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-2.5 px-3">Order Number</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Items</th>
                  <th className="py-2.5 px-3">Total</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3 font-mono font-medium text-indigo-600">
                      <Link href={`/orders/${order.id}`} className="hover:underline">
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-slate-900">{order.customerName}</div>
                      <div className="text-xs text-slate-400">{order.customerEmail}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      {order.totalItems} unit{order.totalItems > 1 ? 's' : ''} ({order.items.length} sku)
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-900">
                      ${order.totalAmount.toFixed(2)}
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge status={order.status} type="order" />
                    </td>
                    <td className="py-3 px-3">
                      <Link
                        href={`/orders/${order.id}`}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline"
                      >
                        Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Category Breakdown & Distribution (1 col) */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-slate-900">Inventory Categories</h3>
              <p className="text-xs text-slate-500">Distribution across storage locations</p>
            </div>
            <Link
              href="/analytics"
              className="flex items-center space-x-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              <BarChart2 className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-4">
            {summary.categories.map((c) => {
              const pct = summary.totalStockUnits > 0
                ? Math.round((c.totalUnits / summary.totalStockUnits) * 100)
                : 0;
              return (
                <div key={c.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">{c.category}</span>
                    <span className="font-semibold text-slate-600">
                      {c.totalUnits} units ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-indigo-600"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>{c.count} unique products</span>
                    <span>${c.totalValue.toLocaleString()}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100">
            <Link
              href="/architecture"
              className="flex items-center justify-center space-x-2 rounded-lg border border-slate-200 bg-slate-50 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <Layers className="h-4 w-4 text-indigo-600" />
              <span>Inspect Distributed Topologies</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
