import React from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import { LowStockAlert } from '@/lib/types';

interface LowStockBannerProps {
  alerts: LowStockAlert[];
}

export default function LowStockBanner({ alerts }: LowStockBannerProps) {
  if (!alerts || alerts.length === 0) return null;

  const criticalCount = alerts.filter((a) => a.severity === 'CRITICAL').length;

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4 mb-6">
      <div className="flex items-start justify-between">
        <div className="flex items-start space-x-3">
          <div className="rounded-lg bg-amber-100 p-2 text-amber-700 mt-0.5">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-amber-900">
              Low Stock Alert ({alerts.length} item{alerts.length > 1 ? 's' : ''} require attention)
            </h4>
            <p className="mt-0.5 text-xs text-amber-700">
              {criticalCount > 0 ? (
                <>
                  <strong className="font-semibold text-rose-700">{criticalCount} item(s) completely out of stock</strong>. Immediate replenishment recommended to prevent order fulfillment delays.
                </>
              ) : (
                'Items have fallen below minimum reorder thresholds.'
              )}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {alerts.slice(0, 4).map((item) => (
                <span
                  key={item.productId}
                  className="inline-flex items-center rounded-md bg-white px-2 py-1 text-xs font-medium text-slate-700 border border-amber-200 shadow-2xs"
                >
                  <span
                    className={`mr-1.5 h-1.5 w-1.5 rounded-full ${
                      item.severity === 'CRITICAL' ? 'bg-rose-500' : 'bg-amber-500'
                    }`}
                  />
                  {item.name} ({item.currentQuantity} remaining, min {item.minStockThreshold})
                </span>
              ))}
              {alerts.length > 4 && (
                <span className="text-xs text-amber-800 self-center">
                  +{alerts.length - 4} more
                </span>
              )}
            </div>
          </div>
        </div>

        <Link
          href="/inventory?lowStockOnly=true"
          className="flex items-center space-x-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 border border-amber-300 hover:bg-amber-100 transition-colors shadow-2xs"
        >
          <span>Manage Stock</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
