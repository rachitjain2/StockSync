import { DatabaseSync } from 'node:sqlite';
import * as path from 'node:path';
import * as fs from 'node:fs';
import {
  Order,
  OrderItem,
  OrderStatus,
  OrderMetrics,
  RpcLog,
} from './types';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'orders.db');
const db = new DatabaseSync(DB_PATH);

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    order_number TEXT UNIQUE NOT NULL,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    shipping_address TEXT NOT NULL,
    status TEXT NOT NULL,
    total_amount REAL NOT NULL,
    total_items INTEGER NOT NULL,
    notes TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL,
    product_id TEXT NOT NULL,
    product_name TEXT NOT NULL,
    unit_price REAL NOT NULL,
    quantity INTEGER NOT NULL,
    subtotal REAL NOT NULL,
    FOREIGN KEY(order_id) REFERENCES orders(id)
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

function mapOrder(row: any, items: OrderItem[]): Order {
  return {
    id: row.id,
    orderNumber: row.order_number,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    shippingAddress: row.shipping_address,
    status: row.status as OrderStatus,
    totalAmount: Number(row.total_amount),
    totalItems: Number(row.total_items),
    notes: row.notes || undefined,
    items,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapItem(row: any): OrderItem {
  return {
    id: row.id,
    orderId: row.order_id,
    productId: row.product_id,
    productName: row.product_name,
    unitPrice: Number(row.unit_price),
    quantity: Number(row.quantity),
    subtotal: Number(row.subtotal),
  };
}

// Seed initial orders if empty
const countStmt = db.prepare('SELECT COUNT(*) as count FROM orders');
const currentCount = (countStmt.get() as any)?.count ?? 0;

if (currentCount === 0) {
  const seedOrders = [
    {
      id: 'ord-101',
      orderNumber: 'ORD-2026-1001',
      customerName: 'AeroTech Industrial Solutions',
      customerEmail: 'procurement@aerotech-ind.com',
      shippingAddress: '4400 Innovation Way, Building 4, Austin, TX 78728',
      status: 'DELIVERED',
      notes: 'Dock 2 delivery, call ahead',
      items: [
        {
          id: 'item-101-1',
          productId: 'prod-001',
          productName: 'ApexLink Enterprise Router X900',
          unitPrice: 499.99,
          quantity: 2,
          subtotal: 999.98,
        },
        {
          id: 'item-101-2',
          productId: 'prod-006',
          productName: 'Shielded Cat6A 10GbE Bulk Reel 305m',
          unitPrice: 185.00,
          quantity: 4,
          subtotal: 740.00,
        },
      ],
      createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
    },
    {
      id: 'ord-102',
      orderNumber: 'ORD-2026-1002',
      customerName: 'Vanguard Automation Labs',
      customerEmail: 'orders@vanguardlabs.io',
      shippingAddress: '120 Science Park Blvd, Suite 210, Boston, MA 02142',
      status: 'SHIPPED',
      notes: 'Priority air freight',
      items: [
        {
          id: 'item-102-1',
          productId: 'prod-002',
          productName: 'OmniScan Industrial Barcode Terminal',
          unitPrice: 320.00,
          quantity: 3,
          subtotal: 960.00,
        },
        {
          id: 'item-102-2',
          productId: 'prod-004',
          productName: 'OptoRelay 4-Channel DIN Controller',
          unitPrice: 45.00,
          quantity: 10,
          subtotal: 450.00,
        },
      ],
      createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
    },
    {
      id: 'ord-103',
      orderNumber: 'ORD-2026-1003',
      customerName: 'Matrix Logistics Hub',
      customerEmail: 'supply@matrixlogistics.com',
      shippingAddress: '880 Logistics Parkway, Bay 14, Chicago, IL 60607',
      status: 'CONFIRMED',
      notes: 'Standard ground shipping',
      items: [
        {
          id: 'item-103-1',
          productId: 'prod-008',
          productName: 'VividPanel 7-inch Capacitive Touch HMI',
          unitPrice: 145.00,
          quantity: 2,
          subtotal: 290.00,
        },
      ],
      createdAt: new Date(Date.now() - 1 * 86400000).toISOString(),
    },
  ];

  const insertOrder = db.prepare(`
    INSERT INTO orders (id, order_number, customer_name, customer_email, shipping_address, status, total_amount, total_items, notes, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertItem = db.prepare(`
    INSERT INTO order_items (id, order_id, product_id, product_name, unit_price, quantity, subtotal)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  for (const o of seedOrders) {
    const totalAmount = o.items.reduce((s, i) => s + i.subtotal, 0);
    const totalItems = o.items.reduce((s, i) => s + i.quantity, 0);
    insertOrder.run(
      o.id,
      o.orderNumber,
      o.customerName,
      o.customerEmail,
      o.shippingAddress,
      o.status,
      totalAmount,
      totalItems,
      o.notes,
      o.createdAt,
      o.createdAt
    );

    for (const it of o.items) {
      insertItem.run(it.id, o.id, it.productId, it.productName, it.unitPrice, it.quantity, it.subtotal);
    }
  }
}

export const OrderDb = {
  createOrder(data: {
    customerName: string;
    customerEmail: string;
    shippingAddress: string;
    status: OrderStatus;
    notes?: string;
    items: {
      productId: string;
      productName: string;
      unitPrice: number;
      quantity: number;
      subtotal: number;
    }[];
  }): Order {
    db.exec('BEGIN IMMEDIATE');
    try {
      const orderId = 'ord-' + Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 6);
      const randomSeq = Math.floor(1000 + Math.random() * 9000);
      const orderNumber = `ORD-2026-${randomSeq}`;
      const now = new Date().toISOString();

      const totalAmount = data.items.reduce((sum, item) => sum + item.subtotal, 0);
      const totalItems = data.items.reduce((sum, item) => sum + item.quantity, 0);

      const orderStmt = db.prepare(`
        INSERT INTO orders (id, order_number, customer_name, customer_email, shipping_address, status, total_amount, total_items, notes, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      orderStmt.run(
        orderId,
        orderNumber,
        data.customerName,
        data.customerEmail,
        data.shippingAddress,
        data.status,
        totalAmount,
        totalItems,
        data.notes || null,
        now,
        now
      );

      const itemStmt = db.prepare(`
        INSERT INTO order_items (id, order_id, product_id, product_name, unit_price, quantity, subtotal)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      const createdItems: OrderItem[] = [];
      for (const item of data.items) {
        const itemId = 'item-' + Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 6);
        itemStmt.run(
          itemId,
          orderId,
          item.productId,
          item.productName,
          item.unitPrice,
          item.quantity,
          item.subtotal
        );
        createdItems.push({
          id: itemId,
          orderId,
          productId: item.productId,
          productName: item.productName,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          subtotal: item.subtotal,
        });
      }

      db.exec('COMMIT');

      return {
        id: orderId,
        orderNumber,
        customerName: data.customerName,
        customerEmail: data.customerEmail,
        shippingAddress: data.shippingAddress,
        status: data.status,
        totalAmount,
        totalItems,
        notes: data.notes,
        items: createdItems,
        createdAt: now,
        updatedAt: now,
      };
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  },

  getOrderById(id: string): Order | null {
    const orderStmt = db.prepare('SELECT * FROM orders WHERE id = ?');
    const orderRow = orderStmt.get(id);
    if (!orderRow) return null;

    const itemsStmt = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
    const itemRows = itemsStmt.all(id);
    const items = itemRows.map(mapItem);

    return mapOrder(orderRow, items);
  },

  getAllOrders(query?: { status?: string; search?: string; limit?: number }): Order[] {
    let sql = 'SELECT * FROM orders WHERE 1=1';
    const params: any[] = [];

    if (query?.status && query.status !== 'ALL') {
      sql += ' AND status = ?';
      params.push(query.status);
    }

    if (query?.search) {
      sql += ' AND (order_number LIKE ? OR customer_name LIKE ? OR customer_email LIKE ?)';
      const term = `%${query.search}%`;
      params.push(term, term, term);
    }

    sql += ' ORDER BY created_at DESC';
    if (query?.limit) {
      sql += ' LIMIT ?';
      params.push(query.limit);
    }

    const orderStmt = db.prepare(sql);
    const orderRows = orderStmt.all(...params);

    const itemsStmt = db.prepare('SELECT * FROM order_items');
    const allItems = itemsStmt.all().map(mapItem);

    const itemsByOrder = new Map<string, OrderItem[]>();
    for (const item of allItems) {
      const list = itemsByOrder.get(item.orderId) || [];
      list.push(item);
      itemsByOrder.set(item.orderId, list);
    }

    return orderRows.map((r: any) => mapOrder(r, itemsByOrder.get(r.id) || []));
  },

  updateOrderStatus(orderId: string, status: OrderStatus): Order {
    const now = new Date().toISOString();
    const stmt = db.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?');
    stmt.run(status, now, orderId);

    const updated = this.getOrderById(orderId);
    if (!updated) {
      throw new Error(`Order ${orderId} not found`);
    }
    return updated;
  },

  getMetrics(): OrderMetrics {
    const orders = this.getAllOrders();
    let totalRevenue = 0;
    let confirmed = 0;
    let processing = 0;
    let shipped = 0;
    let delivered = 0;
    let cancelled = 0;

    for (const o of orders) {
      if (o.status !== 'CANCELLED') {
        totalRevenue += o.totalAmount;
      }
      if (o.status === 'CONFIRMED') confirmed++;
      else if (o.status === 'PROCESSING') processing++;
      else if (o.status === 'SHIPPED') shipped++;
      else if (o.status === 'DELIVERED') delivered++;
      else if (o.status === 'CANCELLED') cancelled++;
    }

    const nonCancelled = orders.length - cancelled;
    const avg = nonCancelled > 0 ? totalRevenue / nonCancelled : 0;

    return {
      totalOrders: orders.length,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      confirmedOrders: confirmed,
      processingOrders: processing,
      shippedOrders: shipped,
      deliveredOrders: delivered,
      cancelledOrders: cancelled,
      averageOrderValue: Math.round(avg * 100) / 100,
    };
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
