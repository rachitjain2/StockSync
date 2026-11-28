'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  BarChart3,
  Network,
  Activity,
  Layers,
} from 'lucide-react';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Inventory', href: '/inventory', icon: Package },
  { name: 'Orders', href: '/orders', icon: ShoppingCart },
  { name: 'Analytics', href: '/analytics', icon: BarChart3 },
  { name: 'Service Architecture', href: '/architecture', icon: Network },
  { name: 'Integration Monitoring', href: '/monitoring', icon: Activity },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 flex-shrink-0 border-r border-slate-200 bg-white min-h-[calc(100vh-4rem)] p-4 flex flex-col justify-between">
      <div className="space-y-6">
        <div>
          <p className="px-3 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Platform Management
          </p>
          <nav className="space-y-1">
            {navigation.map((item) => {
              const isActive =
                item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href);
              const Icon = item.icon;

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center space-x-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon
                    className={`h-5 w-5 flex-shrink-0 ${
                      isActive ? 'text-indigo-600' : 'text-slate-400'
                    }`}
                  />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50/50 to-slate-50 p-3.5">
          <div className="flex items-center space-x-2 text-xs font-semibold text-indigo-900">
            <Layers className="h-4 w-4 text-indigo-600" />
            <span>Graftcode Topology</span>
          </div>
          <p className="mt-1 text-xs text-slate-500 leading-relaxed">
            Order Service remotely invokes Inventory Service via typed Graft packages over WebSocket.
          </p>
          <div className="mt-3 flex items-center justify-between text-[11px] text-slate-600 font-mono">
            <span>Transport:</span>
            <span className="font-semibold text-indigo-700">Hypertube WS</span>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-100 pt-3 text-center">
        <p className="text-[11px] text-slate-400">StockSync Distributed Platform</p>
        <p className="text-[10px] text-slate-400">Built with Graftcode & Next.js</p>
      </div>
    </aside>
  );
}
