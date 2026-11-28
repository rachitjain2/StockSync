'use client';

import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  Package,
  ShoppingCart,
  AlertTriangle,
  DollarSign,
  ArrowUpRight,
  Activity,
  Layers,
  RefreshCw,
} from 'lucide-react';
import MetricCard from '@/components/MetricCard';
import { DashboardAnalytics } from '@/lib/types';

export default function AnalyticsPage() {
  const [data, setData] = useState<DashboardAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/analytics');
      const json = await res.json();
      if (json.success) {
        setData(json.analytics);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading || !data) {
    return (
      <div className="flex h-64 items-center justify-center space-x-2 text-slate-500">
        <RefreshCw className="h-5 w-5 animate-spin text-indigo-600" />
        <span>Calculating distributed analytics via Analytics Service...</span>
      </div>
    );
  }

  const { inventory, orders, demand, lowStock, revenue } = data;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Distributed Business Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time cross-service intelligence aggregating Inventory, Order, and Revenue telemetry through Graftcode.
          </p>
        </div>

        <button
          onClick={fetchAnalytics}
          className="inline-flex items-center space-x-2 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5 text-indigo-600" />
          <span>Refresh Metrics</span>
        </button>
      </div>

      {/* Top Level Key Ratios Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <MetricCard
          title="Projected Monthly Run Rate"
          value={`$${revenue.projectedMonthlyRunRate.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          subtitle="Based on 30-day velocity"
          icon={TrendingUp}
          accentColor="indigo"
          trend="+14.2%"
        />
        <MetricCard
          title="Average Order Value (AOV)"
          value={`$${orders.averageOrderValue.toFixed(2)}`}
          subtitle={`Across ${orders.totalOrders} total orders`}
          icon={DollarSign}
          accentColor="emerald"
          trend="+6.1%"
        />
        <MetricCard
          title="Order Fulfillment Rate"
          value={`${orders.fulfillmentRate}%`}
          subtitle={`${orders.deliveredCount} delivered, ${orders.confirmedCount + orders.processingCount} active`}
          icon={ShoppingCart}
          accentColor="blue"
          trend="Healthy"
        />
        <MetricCard
          title="Estimated Restock Cost"
          value={`$${lowStock.estimatedRestockCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          subtitle={`For ${lowStock.totalDeficitUnits} deficit units`}
          icon={AlertTriangle}
          accentColor={lowStock.criticalAlertsCount > 0 ? 'rose' : 'amber'}
          trend={`${lowStock.criticalAlertsCount} Critical`}
          trendPositive={lowStock.criticalAlertsCount === 0}
        />
      </div>

      {/* 30-Day Revenue Trend (Custom Responsive SVG Chart) */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold text-slate-900">30-Day Revenue & Demand Trajectory</h3>
            <p className="text-xs text-slate-500">
              Simulated 30-day trends combined with live order fulfillment telemetry
            </p>
          </div>
          <div className="text-right">
            <span className="text-xs text-slate-400 font-medium">30-Day Total</span>
            <div className="font-bold font-mono text-emerald-600 text-lg">
              ${revenue.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </div>
          </div>
        </div>

        {/* Visual Bar Graph */}
        <div className="pt-4">
          <div className="flex items-end space-x-1.5 h-48 w-full border-b border-slate-200 pb-2">
            {revenue.dailyTrend.map((pt, idx) => {
              const maxRev = Math.max(...revenue.dailyTrend.map((d) => d.revenue)) || 1;
              const heightPct = Math.max(10, Math.round((pt.revenue / maxRev) * 100));

              return (
                <div key={idx} className="flex-1 flex flex-col items-center group relative">
                  {/* Tooltip */}
                  <div className="absolute -top-12 z-20 hidden group-hover:flex flex-col items-center bg-slate-900 text-white text-[10px] py-1 px-2 rounded shadow-lg pointer-events-none whitespace-nowrap">
                    <span>{pt.date}</span>
                    <span className="font-bold font-mono text-emerald-400">${pt.revenue.toFixed(0)}</span>
                  </div>

                  <div
                    className="w-full bg-indigo-500 hover:bg-indigo-600 rounded-t transition-all cursor-pointer"
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-[11px] text-slate-400 pt-2 font-mono">
            <span>{revenue.dailyTrend[0]?.date || '30 days ago'}</span>
            <span>15 days ago</span>
            <span>Today (Live)</span>
          </div>
        </div>
      </div>

      {/* Two Column Section: Category Revenue & Low Stock Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Revenue Breakdown */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="font-semibold text-slate-900 mb-1">Revenue by Product Category</h3>
          <p className="text-xs text-slate-500 mb-4">Contribution to gross inventory volume</p>

          <div className="space-y-3.5">
            {revenue.topCategories.map((c) => (
              <div key={c.category} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-800">{c.category}</span>
                  <span className="font-mono font-semibold text-slate-700">
                    ${c.revenue.toLocaleString()} ({c.percentage}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${c.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Low Stock Deficit Matrix */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <h3 className="font-semibold text-slate-900">Restock Priority Matrix</h3>
            <span className="rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5">
              {lowStock.itemsNeedingAttention.length} Items
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Items below reorder thresholds needing purchase orders
          </p>

          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {lowStock.itemsNeedingAttention.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-8">All stock levels healthy.</p>
            ) : (
              lowStock.itemsNeedingAttention.map((item) => (
                <div
                  key={item.productId}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-900">{item.name}</div>
                    <div className="text-[11px] text-slate-500">
                      Category: {item.category} • Current: <strong>{item.currentStock}</strong> / Min: {item.minThreshold}
                    </div>
                  </div>
                  <div className="text-right">
                    <span
                      className={`font-mono font-bold px-2 py-0.5 rounded text-[10px] ${
                        item.severity === 'CRITICAL'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      Deficit: -{item.deficit} units
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Product Demand & Velocity Analysis Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-slate-900">Product Sales Velocity & Demand Analysis</h3>
            <p className="text-xs text-slate-500">
              Cross-service analytics correlating sales frequency from Order Service with available inventory from Inventory Service
            </p>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            Generated via Graftcode Analytics Engine
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-2.5 px-4">Product Name</th>
                <th className="py-2.5 px-4">Category</th>
                <th className="py-2.5 px-4">Units Sold</th>
                <th className="py-2.5 px-4">Revenue Generated</th>
                <th className="py-2.5 px-4">Current Stock</th>
                <th className="py-2.5 px-4">Turnover Rate</th>
                <th className="py-2.5 px-4">Velocity Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {demand.map((item) => {
                let badgeColor = 'bg-slate-100 text-slate-600';
                if (item.velocityCategory === 'HIGH') badgeColor = 'bg-emerald-100 text-emerald-800 font-bold';
                else if (item.velocityCategory === 'MEDIUM') badgeColor = 'bg-blue-100 text-blue-800 font-semibold';
                else if (item.velocityCategory === 'LOW') badgeColor = 'bg-amber-100 text-amber-800';

                return (
                  <tr key={item.productId} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4 font-medium text-slate-900">{item.productName}</td>
                    <td className="py-3 px-4 text-slate-600">{item.category}</td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">{item.unitsSold}</td>
                    <td className="py-3 px-4 font-mono font-semibold text-emerald-600">
                      ${item.totalRevenue.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700">{item.currentStock} units</td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">{item.turnoverRate}%</td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] ${badgeColor}`}>
                        {item.velocityCategory} VELOCITY
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
