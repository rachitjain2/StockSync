"use client";

import React, { useState, useEffect } from "react";
import {
  Server,
  Network,
  Cpu,
  Layers,
  CheckCircle2,
  AlertCircle,
  Play,
  RotateCw,
  ArrowRight,
  ShieldAlert,
  Terminal,
  Activity,
  Zap,
} from "lucide-react";

interface NodeStatus {
  service: string;
  port: number;
  protocol: string;
  status: "ONLINE" | "OFFLINE" | "DEGRADED";
  latencyMs: number;
  lastChecked: string;
}

interface DemoResult {
  success: boolean;
  type: string;
  message: string;
  traceId?: string;
  latencyMs?: number;
  timestamp?: string;
  payload?: any;
  serviceResponse?: any;
}

export default function ArchitecturePage() {
  const [nodes, setNodes] = useState<NodeStatus[]>([]);
  const [loadingNodes, setLoadingNodes] = useState(true);
  const [runningRpc, setRunningRpc] = useState(false);
  const [activeTab, setActiveTab] = useState<"check" | "deduct">("check");
  const [demoResult, setDemoResult] = useState<DemoResult | null>(null);

  // Form states for stock check demo
  const [checkSku, setCheckSku] = useState("PROD-001");
  const [checkQty, setCheckQty] = useState(3);

  // Form states for deduct demo
  const [deductSku, setDeductSku] = useState("PROD-002");
  const [deductQty, setDeductQty] = useState(2);

  const fetchNodeStatus = async () => {
    try {
      setLoadingNodes(true);
      const res = await fetch("/api/monitoring?view=cluster");
      if (res.ok) {
        const data = await res.json();
        setNodes(data.nodes || []);
      }
    } catch (e) {
      console.error("Failed to fetch node status", e);
    } finally {
      setLoadingNodes(false);
    }
  };

  useEffect(() => {
    fetchNodeStatus();
    const interval = setInterval(fetchNodeStatus, 8000);
    return () => clearInterval(interval);
  }, []);

  const triggerStockCheckRpc = async () => {
    try {
      setRunningRpc(true);
      setDemoResult(null);
      const res = await fetch("/api/architecture/demo-rpc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "check_stock",
          sku: checkSku,
          quantity: Number(checkQty),
        }),
      });
      const data = await res.json();
      setDemoResult(data);
    } catch (err: any) {
      setDemoResult({
        success: false,
        type: "check_stock",
        message: err.message || "Failed to trigger RPC",
      });
    } finally {
      setRunningRpc(false);
    }
  };

  const triggerTransactionalDeductRpc = async () => {
    try {
      setRunningRpc(true);
      setDemoResult(null);
      const res = await fetch("/api/architecture/demo-rpc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "transactional_deduct_restore",
          sku: deductSku,
          quantity: Number(deductQty),
        }),
      });
      const data = await res.json();
      setDemoResult(data);
    } catch (err: any) {
      setDemoResult({
        success: false,
        type: "transactional_deduct_restore",
        message: err.message || "Failed to trigger RPC",
      });
    } finally {
      setRunningRpc(false);
    }
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 mb-2">
            <Network className="w-3.5 h-3.5" /> PS21 Microservices &amp; Distributed Systems
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            System Topology &amp; Graftcode RPC Architecture
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Real-time topology demonstrating independent backend microservices communicating via
            the official Graftcode Gateway binary (gg.exe) and WebSocket RPC protocol.
          </p>
        </div>
        <button
          onClick={fetchNodeStatus}
          disabled={loadingNodes}
          className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition shadow-sm"
        >
          <RotateCw className={`w-4 h-4 ${loadingNodes ? "animate-spin" : ""}`} />
          Refresh Topology
        </button>
      </div>

      {/* Visual Distributed Architecture Flow Diagram */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900 mb-2 flex items-center gap-2">
          <Layers className="w-5 h-5 text-indigo-600" />
          Distributed System Topology Diagram
        </h2>
        <p className="text-xs text-slate-500 mb-6">
          Every cross-service interaction uses compiled Graft UGM facades over persistent WebSocket channels. No custom REST or Axios endpoints are used for inter-service RPC.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 items-center">
          {/* Frontend Tier */}
          <div className="border-2 border-indigo-200 bg-indigo-50/50 rounded-xl p-5 text-center flex flex-col items-center">
            <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center mb-3 shadow-md">
              <Layers className="w-6 h-6" />
            </div>
            <div className="font-bold text-slate-900 text-sm">Next.js Client Tier</div>
            <div className="text-xs text-indigo-700 font-mono mt-1">Frontend Dashboard</div>
            <div className="mt-3 px-2 py-1 rounded bg-white text-[11px] font-mono text-slate-600 border border-indigo-100">
              React 19 / SSR
            </div>
          </div>

          {/* Arrow / Gateway */}
          <div className="flex flex-col items-center justify-center">
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-amber-500" /> WS RPC
            </div>
            <div className="hidden lg:flex w-full items-center">
              <div className="h-0.5 bg-slate-300 flex-1"></div>
              <ArrowRight className="w-5 h-5 text-slate-400 mx-1" />
            </div>
            <div className="lg:hidden h-6 w-0.5 bg-slate-300 my-2"></div>
            <div className="text-[11px] text-slate-400 font-mono mt-1">Protobuf / JSON-RPC</div>
          </div>

          {/* Graftcode Gateway Hub */}
          <div className="border-2 border-amber-300 bg-amber-50/50 rounded-xl p-5 text-center flex flex-col items-center relative overflow-hidden">
            <div className="absolute top-2 right-2 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-amber-500 text-white flex items-center justify-center mb-3 shadow-md">
              <Network className="w-6 h-6" />
            </div>
            <div className="font-bold text-slate-900 text-sm">Graftcode Gateway</div>
            <div className="text-xs text-amber-800 font-mono mt-1">gg.exe (v1.5.1)</div>
            <div className="mt-3 px-2.5 py-1 rounded bg-white text-[11px] font-mono text-slate-700 border border-amber-200">
              Ports :8081 | :8082 | :8083
            </div>
          </div>

          {/* Microservices Tier */}
          <div className="space-y-3">
            {/* Inventory Service */}
            <div className="border border-emerald-300 bg-emerald-50/60 rounded-lg p-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">
                  INV
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">Inventory Service</div>
                  <div className="text-[10px] text-emerald-800 font-mono">Port 8081 &bull; SQLite Persistence</div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                ACTIVE
              </span>
            </div>

            {/* Order Service */}
            <div className="border border-sky-300 bg-sky-50/60 rounded-lg p-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded bg-sky-600 text-white flex items-center justify-center text-xs font-bold">
                  ORD
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">Order Service</div>
                  <div className="text-[10px] text-sky-800 font-mono">Port 8082 &bull; Inter-service Caller</div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-sky-100 text-sky-800 border border-sky-200">
                ACTIVE
              </span>
            </div>

            {/* Analytics Service */}
            <div className="border border-purple-300 bg-purple-50/60 rounded-lg p-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded bg-purple-600 text-white flex items-center justify-center text-xs font-bold">
                  ANA
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">Analytics Service</div>
                  <div className="text-[10px] text-purple-800 font-mono">Port 8083 &bull; Aggregator Engine</div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-100 text-purple-800 border border-purple-200">
                ACTIVE
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Cluster Node Status Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900 mb-4 flex items-center gap-2">
          <Server className="w-5 h-5 text-indigo-600" />
          Cluster Node &amp; Gateway Health
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-medium">
              <tr>
                <th className="py-3 px-4">Service</th>
                <th className="py-3 px-4">Gateway Endpoint</th>
                <th className="py-3 px-4">Vision HTTP</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Heartbeat Latency</th>
                <th className="py-3 px-4">Last Checked</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-xs">
              {nodes.length > 0 ? (
                nodes.map((n, i) => (
                  <tr key={i} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4 font-bold text-slate-800 font-sans">{n.service}</td>
                    <td className="py-3 px-4 text-slate-600">ws://localhost:{n.port}/ws</td>
                    <td className="py-3 px-4 text-slate-500">
                      <a
                        href={`http://localhost:${n.port}/GV`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-indigo-600 hover:underline"
                      >
                        http://localhost:{n.port}/GV
                      </a>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full font-semibold ${
                          n.status === "ONLINE"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            n.status === "ONLINE" ? "bg-emerald-500" : "bg-rose-500"
                          }`}
                        />
                        {n.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700">{n.latencyMs} ms</td>
                    <td className="py-3 px-4 text-slate-400 font-sans">{new Date(n.lastChecked).toLocaleTimeString()}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-4 text-center text-slate-400 font-sans">
                    {loadingNodes ? "Querying Gateway health..." : "No Gateway nodes found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Service-to-Service Demonstration Panel */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-white shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-800 gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Terminal className="w-5 h-5 text-emerald-400" />
              <h2 className="text-base font-bold text-white">
                Live Inter-Service RPC Demonstration (Order &rarr; Inventory)
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Trigger a real, verifiable backend-to-backend Graftcode call through the running Gateway.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-slate-800 p-1 rounded-lg">
            <button
              onClick={() => setActiveTab("check")}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                activeTab === "check" ? "bg-indigo-600 text-white shadow" : "text-slate-300 hover:text-white"
              }`}
            >
              1. Remote Stock Check
            </button>
            <button
              onClick={() => setActiveTab("deduct")}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                activeTab === "deduct" ? "bg-indigo-600 text-white shadow" : "text-slate-300 hover:text-white"
              }`}
            >
              2. Transactional Deduct &amp; Restore
            </button>
          </div>
        </div>

        {/* Tab 1: Remote Stock Check */}
        {activeTab === "check" && (
          <div className="mt-6 space-y-4">
            <div className="bg-slate-800/60 border border-slate-700/80 rounded-lg p-4">
              <div className="text-xs text-slate-300 mb-3 font-semibold flex items-center gap-2">
                <Activity className="w-4 h-4 text-indigo-400" />
                Execution Flow: OrderService.checkStockAvailability() &rarr; Graftcode Gateway &rarr; InventoryService.checkStockAvailability()
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-mono text-slate-400 mb-1">Target SKU</label>
                  <input
                    type="text"
                    value={checkSku}
                    onChange={(e) => setCheckSku(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-slate-400 mb-1">Requested Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={checkQty}
                    onChange={(e) => setCheckQty(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    onClick={triggerStockCheckRpc}
                    disabled={runningRpc}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded text-xs font-semibold shadow transition"
                  >
                    <Play className={`w-3.5 h-3.5 ${runningRpc ? "animate-spin" : ""}`} />
                    {runningRpc ? "Invoking RPC..." : "Dispatch Check RPC"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Transactional Deduct & Restore */}
        {activeTab === "deduct" && (
          <div className="mt-6 space-y-4">
            <div className="bg-slate-800/60 border border-slate-700/80 rounded-lg p-4">
              <div className="text-xs text-slate-300 mb-3 font-semibold flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                Execution Flow: OrderService.createOrder() &rarr; Inventory Deduct RPC &rarr; Immediate Compensating Restore RPC
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-mono text-slate-400 mb-1">Product SKU</label>
                  <input
                    type="text"
                    value={deductSku}
                    onChange={(e) => setDeductSku(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono text-slate-400 mb-1">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={deductQty}
                    onChange={(e) => setDeductQty(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    onClick={triggerTransactionalDeductRpc}
                    disabled={runningRpc}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white rounded text-xs font-semibold shadow transition"
                  >
                    <Play className={`w-3.5 h-3.5 ${runningRpc ? "animate-spin" : ""}`} />
                    {runningRpc ? "Executing 2-Phase RPC..." : "Dispatch Deduct/Restore RPC"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Live RPC Console Output */}
        {demoResult && (
          <div className="mt-6 bg-slate-950 border border-slate-800 rounded-lg p-4 font-mono text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
              <span className="text-slate-400 font-semibold flex items-center gap-2">
                {demoResult.success ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-400" />
                )}
                Execution Trace &bull; {demoResult.type}
              </span>
              <span className="text-[11px] text-slate-500">
                Latency: <span className="text-emerald-400 font-bold">{demoResult.latencyMs ?? 0} ms</span> | Trace:{" "}
                <span className="text-indigo-400">{demoResult.traceId ?? "N/A"}</span>
              </span>
            </div>
            <pre className="text-emerald-300 overflow-x-auto whitespace-pre-wrap leading-relaxed">
              {JSON.stringify(demoResult, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
