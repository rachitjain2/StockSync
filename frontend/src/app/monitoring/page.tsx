"use client";

import React, { useState, useEffect } from "react";
import {
  Activity,
  Search,
  Filter,
  RotateCw,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  X,
  Clock,
  Layers,
  ArrowRight,
} from "lucide-react";

interface RpcLog {
  id: string;
  timestamp: string;
  caller: string;
  target: string;
  method: string;
  status: "SUCCESS" | "FAILED";
  latencyMs: number;
  payload: any;
  result: any;
  error?: string;
  sourceService?: string;
}

export default function MonitoringPage() {
  const [logs, setLogs] = useState<RpcLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCaller, setFilterCaller] = useState("ALL");
  const [filterTarget, setFilterTarget] = useState("ALL");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [searchMethod, setSearchMethod] = useState("");
  const [selectedLog, setSelectedLog] = useState<RpcLog | null>(null);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/monitoring");
      if (res.ok) {
        const data = await res.json();
        setLogs(data.logs || []);
      }
    } catch (err) {
      console.error("Failed to load RPC monitoring logs", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
    const interval = setInterval(fetchLogs, 5000);
    return () => clearInterval(interval);
  }, []);

  // Filter logs
  const filteredLogs = logs.filter((log) => {
    if (filterCaller !== "ALL" && !log.caller.toLowerCase().includes(filterCaller.toLowerCase())) return false;
    if (filterTarget !== "ALL" && !log.target.toLowerCase().includes(filterTarget.toLowerCase())) return false;
    if (filterStatus !== "ALL" && log.status !== filterStatus) return false;
    if (searchMethod && !log.method.toLowerCase().includes(searchMethod.toLowerCase())) return false;
    return true;
  });

  // Calculate stats
  const totalCalls = logs.length;
  const successCalls = logs.filter((l) => l.status === "SUCCESS").length;
  const failedCalls = logs.filter((l) => l.status === "FAILED").length;
  const latencies = logs.map((l) => l.latencyMs).sort((a, b) => a - b);
  const avgLatency =
    latencies.length > 0 ? (latencies.reduce((a, b) => a + b, 0) / latencies.length).toFixed(1) : 0;
  const p95Latency =
    latencies.length > 0 ? latencies[Math.floor(latencies.length * 0.95)] || latencies[latencies.length - 1] : 0;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 mb-2">
            <Activity className="w-3.5 h-3.5" /> Live Remote Method Invocation Telemetry
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Graftcode Integration &amp; RPC Monitoring</h1>
          <p className="text-sm text-slate-600 mt-1">
            Real-time audit log of frontend-to-backend and backend-to-backend calls routed through the Graftcode Gateway.
          </p>
        </div>
        <button
          onClick={fetchLogs}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition shadow-sm"
        >
          <RotateCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          Refresh Stream
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Invocations</div>
          <div className="text-2xl font-bold text-slate-900 mt-1 font-mono">{totalCalls}</div>
          <div className="text-[11px] text-slate-400 mt-1">Across all 3 services</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="text-xs font-medium text-emerald-600 uppercase tracking-wider">Successful Invocations</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1 font-mono">{successCalls}</div>
          <div className="text-[11px] text-emerald-600/80 mt-1">
            {totalCalls > 0 ? ((successCalls / totalCalls) * 100).toFixed(1) : 100}% reliability
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="text-xs font-medium text-rose-600 uppercase tracking-wider">Failed / Rejected</div>
          <div className="text-2xl font-bold text-rose-700 mt-1 font-mono">{failedCalls}</div>
          <div className="text-[11px] text-rose-500 mt-1">Stockouts or faults</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">Mean Latency</div>
          <div className="text-2xl font-bold text-indigo-600 mt-1 font-mono">{avgLatency} ms</div>
          <div className="text-[11px] text-slate-400 mt-1">End-to-end WebSocket roundtrip</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">P95 Latency</div>
          <div className="text-2xl font-bold text-purple-600 mt-1 font-mono">{p95Latency} ms</div>
          <div className="text-[11px] text-slate-400 mt-1">95th percentile threshold</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex flex-1 w-full md:w-auto items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search method name (e.g. checkStock, updateBatch, getProducts)..."
            value={searchMethod}
            onChange={(e) => setSearchMethod(e.target.value)}
            className="bg-transparent border-none text-xs w-full focus:outline-none text-slate-800"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <Filter className="w-3.5 h-3.5" /> Caller:
            <select
              value={filterCaller}
              onChange={(e) => setFilterCaller(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs text-slate-700 font-mono"
            >
              <option value="ALL">All Callers</option>
              <option value="OrderService">OrderService</option>
              <option value="Frontend">Frontend / API</option>
              <option value="AnalyticsService">AnalyticsService</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            Target:
            <select
              value={filterTarget}
              onChange={(e) => setFilterTarget(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs text-slate-700 font-mono"
            >
              <option value="ALL">All Targets</option>
              <option value="InventoryService">InventoryService</option>
              <option value="OrderService">OrderService</option>
              <option value="AnalyticsService">AnalyticsService</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            Status:
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded px-2 py-1 text-xs text-slate-700 font-mono"
            >
              <option value="ALL">All Statuses</option>
              <option value="SUCCESS">SUCCESS</option>
              <option value="FAILED">FAILED</option>
            </select>
          </div>
        </div>
      </div>

      {/* Invocations Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div className="font-semibold text-slate-900 text-sm">RPC Audit Trail</div>
          <span className="text-xs text-slate-500 font-mono">Showing {filteredLogs.length} events</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Caller &rarr; Target</th>
                <th className="py-3 px-4">Method Invoked</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Latency</th>
                <th className="py-3 px-4 text-right">Inspection</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.length > 0 ? (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      <div className="flex items-center gap-1.5">
                        <span className="text-indigo-600">{log.caller}</span>
                        <ArrowRight className="w-3 h-3 text-slate-400" />
                        <span className="text-emerald-700">{log.target}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-900 font-medium">
                      <code>{log.method}()</code>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold text-[10px] ${
                          log.status === "SUCCESS"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}
                      >
                        {log.status === "SUCCESS" ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <AlertCircle className="w-3 h-3" />
                        )}
                        {log.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{log.latencyMs} ms</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setSelectedLog(log)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 border border-slate-200 rounded transition font-sans text-xs"
                      >
                        <ExternalLink className="w-3 h-3" /> Inspect Trace
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 font-sans">
                    {loading ? "Loading telemetry..." : "No RPC logs match the current filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Trace Inspection Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-600" />
                <h3 className="font-bold text-slate-900 text-sm">RPC Telemetry Trace Inspector</h3>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="text-slate-400 hover:text-slate-600 rounded p-1 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs">
                <div>
                  <div className="text-slate-400 font-mono uppercase text-[10px]">Trace ID</div>
                  <div className="font-mono font-bold text-slate-800 mt-0.5">{selectedLog.id}</div>
                </div>
                <div>
                  <div className="text-slate-400 font-mono uppercase text-[10px]">Latency</div>
                  <div className="font-mono font-bold text-emerald-600 mt-0.5">{selectedLog.latencyMs} ms</div>
                </div>
                <div>
                  <div className="text-slate-400 font-mono uppercase text-[10px]">Status</div>
                  <div
                    className={`font-mono font-bold mt-0.5 ${
                      selectedLog.status === "SUCCESS" ? "text-emerald-700" : "text-rose-600"
                    }`}
                  >
                    {selectedLog.status}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 font-mono uppercase text-[10px]">Recorded At</div>
                  <div className="font-mono text-slate-700 mt-0.5">
                    {new Date(selectedLog.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-indigo-600" />
                  Invocation Pipeline
                </div>
                <div className="bg-slate-900 rounded-lg p-3 font-mono text-xs text-white flex items-center justify-between">
                  <div className="text-indigo-400 font-bold">{selectedLog.caller}</div>
                  <div className="text-slate-500 flex items-center gap-1 text-[11px]">
                    &mdash;&mdash; [Graftcode Gateway ws://] &mdash;&mdash;&gt;
                  </div>
                  <div className="text-emerald-400 font-bold">{selectedLog.target}</div>
                </div>
                <div className="mt-1 text-right text-[11px] font-mono text-slate-500">
                  Method: <span className="font-bold text-slate-800">{selectedLog.method}()</span>
                </div>
              </div>

              {/* Payload */}
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-1">Invocation Arguments (Payload):</div>
                <pre className="bg-slate-950 text-slate-200 rounded-lg p-3 text-xs font-mono overflow-x-auto max-h-40 border border-slate-800">
                  {JSON.stringify(selectedLog.payload, null, 2)}
                </pre>
              </div>

              {/* Result */}
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-1">
                  Returned Value / Gateway Response:
                </div>
                <pre className="bg-slate-950 text-emerald-300 rounded-lg p-3 text-xs font-mono overflow-x-auto max-h-40 border border-slate-800">
                  {JSON.stringify(selectedLog.result, null, 2)}
                </pre>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-4 py-1.5 bg-slate-900 text-white rounded text-xs font-medium hover:bg-slate-800 transition shadow"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
