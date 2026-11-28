import { DatabaseSync } from 'node:sqlite';
import * as path from 'node:path';
import * as fs from 'node:fs';
import {
  DailyRevenuePoint,
  RpcLog,
} from './types';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'analytics.db');
const db = new DatabaseSync(DB_PATH);

db.exec(`
  CREATE TABLE IF NOT EXISTS historical_daily_revenue (
    date TEXT PRIMARY KEY,
    revenue REAL NOT NULL,
    orders_count INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS rpc_logs (
    id TEXT PRIMARY KEY,
    timestamp TEXT NOT NULL,
    caller TEXT NOT NULL,
    target TEXT NOT NULL,
    method TEXT NOT NULL,
    status TEXT NOT NULL,
    latency_ms REAL NOT NULL,
    details TEXT NOT NULL
  );
`);

// Seed 30-day realistic historical revenue data if empty
const countStmt = db.prepare('SELECT COUNT(*) as count FROM historical_daily_revenue');
const currentCount = (countStmt.get() as any)?.count ?? 0;

if (currentCount === 0) {
  const insertStmt = db.prepare(`
    INSERT INTO historical_daily_revenue (date, revenue, orders_count)
    VALUES (?, ?, ?)
  `);

  const now = Date.now();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now - i * 86400000);
    const dateStr = d.toISOString().split('T')[0];
    // Realistic revenue between $1200 and $3800, fluctuating by weekday
    const dayOfWeek = d.getDay();
    const baseMultiplier = dayOfWeek === 0 || dayOfWeek === 6 ? 0.6 : 1.0;
    const randomFactor = 0.85 + Math.random() * 0.3;
    const revenue = Math.round((2400 * baseMultiplier * randomFactor) * 100) / 100;
    const ordersCount = Math.floor(revenue / (180 + Math.random() * 80));
    insertStmt.run(dateStr, revenue, ordersCount);
  }
}

export const AnalyticsDb = {
  getDailyTrend(days: number = 30): DailyRevenuePoint[] {
    const stmt = db.prepare('SELECT * FROM historical_daily_revenue ORDER BY date DESC LIMIT ?');
    const rows = stmt.all(days);
    return rows.reverse().map((r: any) => ({
      date: r.date,
      revenue: Number(r.revenue),
      ordersCount: Number(r.orders_count),
    }));
  },

  recordTodayRevenue(revenueDelta: number, orderCountDelta: number = 1): void {
    const today = new Date().toISOString().split('T')[0];
    const selectStmt = db.prepare('SELECT * FROM historical_daily_revenue WHERE date = ?');
    const row = selectStmt.get(today) as any;

    if (row) {
      const updateStmt = db.prepare('UPDATE historical_daily_revenue SET revenue = revenue + ?, orders_count = orders_count + ? WHERE date = ?');
      updateStmt.run(revenueDelta, orderCountDelta, today);
    } else {
      const insertStmt = db.prepare('INSERT INTO historical_daily_revenue (date, revenue, orders_count) VALUES (?, ?, ?)');
      insertStmt.run(today, revenueDelta, orderCountDelta);
    }
  },

  logRpc(data: {
    caller: string;
    target: string;
    method: string;
    status: 'SUCCESS' | 'FAILED';
    latencyMs: number;
    details: string;
  }): void {
    const id = 'rpc-' + Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 6);
    const now = new Date().toISOString();
    const stmt = db.prepare(`
      INSERT INTO rpc_logs (id, timestamp, caller, target, method, status, latency_ms, details)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(id, now, data.caller, data.target, data.method, data.status, data.latencyMs, data.details);
  },

  getRpcLogs(limit: number = 50): RpcLog[] {
    const stmt = db.prepare('SELECT * FROM rpc_logs ORDER BY timestamp DESC LIMIT ?');
    const rows = stmt.all(limit);
    return rows.map((r: any) => ({
      id: r.id,
      timestamp: r.timestamp,
      caller: r.caller,
      target: r.target,
      method: r.method,
      status: r.status as 'SUCCESS' | 'FAILED',
      latencyMs: Number(r.latency_ms),
      details: r.details,
    }));
  },
};
