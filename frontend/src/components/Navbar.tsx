'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Activity, ShieldCheck, Box, RefreshCw } from 'lucide-react';
import { ServiceGatewayStatus } from '@/lib/types';

export default function Navbar() {
  const [gateways, setGateways] = useState<ServiceGatewayStatus[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchStatus = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/monitoring');
      const data = await res.json();
      if (data.success) {
        setGateways(data.gateways || []);
      }
    } catch {
      // offline fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 15000);
    return () => clearInterval(interval);
  }, []);

  const onlineCount = gateways.filter((g) => g.status === 'ONLINE').length;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="flex h-16 items-center justify-between px-6">
        <div className="flex items-center space-x-3">
          <Link href="/" className="flex items-center space-x-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
              <Box className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">StockSync</span>
              <span className="ml-2 rounded bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700 border border-indigo-200">
                PS21 Distributed
              </span>
            </div>
          </Link>
        </div>

        <div className="flex items-center space-x-4">
          {/* Graftcode Gateway Live Status Badge */}
          <Link
            href="/architecture"
            className="flex items-center space-x-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <span className="relative flex h-2 w-2">
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                  onlineCount > 0 ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
              />
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  onlineCount > 0 ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
            </span>
            <span>
              Graftcode Gateway: <strong className="font-semibold text-slate-900">{onlineCount}/3</strong> Active
            </span>
            <Activity className="h-3.5 w-3.5 text-slate-400 ml-1" />
          </Link>

          {/* Project Key Active Indicator */}
          <div className="hidden sm:flex items-center space-x-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600">
            <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
            <span className="text-slate-500">Project Key:</span>
            <span className="font-mono font-medium text-slate-800">rachitjain</span>
          </div>

          <button
            onClick={fetchStatus}
            disabled={loading}
            title="Refresh Service Gateway Health"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 transition-colors"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
          </button>
        </div>
      </div>
    </header>
  );
}
