import { DatabaseSync } from 'node:sqlite';
import * as path from 'node:path';
import * as fs from 'node:fs';
import {
  Product,
  InventoryTransaction,
  LowStockAlert,
  InventorySummary,
  CategorySummary,
  RpcLog,
} from './types';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'inventory.db');
const db = new DatabaseSync(DB_PATH);

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    sku TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    price REAL NOT NULL,
    quantity INTEGER NOT NULL,
    min_stock_threshold INTEGER NOT NULL,
    location TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL,
    product_name TEXT NOT NULL,
    delta INTEGER NOT NULL,
    quantity_before INTEGER NOT NULL,
    quantity_after INTEGER NOT NULL,
    reason TEXT NOT NULL,
    reference_id TEXT,
    timestamp TEXT NOT NULL,
    FOREIGN KEY(product_id) REFERENCES products(id)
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

function computeStatus(quantity: number, threshold: number): 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' {
  if (quantity <= 0) return 'OUT_OF_STOCK';
  if (quantity <= threshold) return 'LOW_STOCK';
  return 'IN_STOCK';
}

function mapProduct(row: any): Product {
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    description: row.description,
    category: row.category,
    price: Number(row.price),
    quantity: Number(row.quantity),
    minStockThreshold: Number(row.min_stock_threshold),
    location: row.location,
    status: computeStatus(Number(row.quantity), Number(row.min_stock_threshold)),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// Seed initial catalog if empty
const countStmt = db.prepare('SELECT COUNT(*) as count FROM products');
const currentCount = (countStmt.get() as any)?.count ?? 0;

if (currentCount === 0) {
  const seedProducts = [
    {
      id: 'prod-001',
      sku: 'SKU-RTR-X900',
      name: 'ApexLink Enterprise Router X900',
      description: 'High-throughput dual-band multi-WAN gigabit rackmount enterprise router with hardware acceleration.',
      category: 'Networking',
      price: 499.99,
      quantity: 45,
      minStockThreshold: 10,
      location: 'Aisle 1, Bay A-01',
    },
    {
      id: 'prod-002',
      sku: 'SKU-SCN-200',
      name: 'OmniScan Industrial Barcode Terminal',
      description: 'Rugged Android 13 barcode terminal with 2D imager, IP67 waterproof rating, and 5000mAh swappable battery.',
      category: 'Hardware',
      price: 320.00,
      quantity: 18,
      minStockThreshold: 8,
      location: 'Aisle 1, Bay B-04',
    },
    {
      id: 'prod-003',
      sku: 'SKU-SNS-TEMP',
      name: 'TempSense IoT Precision Probe',
      description: 'Sub-zero industrial digital temperature sensor with RS-485 Modbus and MQTT telemetry.',
      category: 'Sensors',
      price: 85.50,
      quantity: 6, // Low stock on purpose
      minStockThreshold: 15,
      location: 'Aisle 2, Bin C-12',
    },
    {
      id: 'prod-004',
      sku: 'SKU-RLY-4CH',
      name: 'OptoRelay 4-Channel DIN Controller',
      description: 'Optocoupled industrial 24V relay module with DIN rail mount and surge protection.',
      category: 'Electronics',
      price: 45.00,
      quantity: 120,
      minStockThreshold: 25,
      location: 'Aisle 2, Bin D-03',
    },
    {
      id: 'prod-005',
      sku: 'SKU-PWR-48V',
      name: 'VoltaMax 48V DIN-Rail Power Supply',
      description: '240W 48V 5A switching power supply with PFC and 94% peak conversion efficiency.',
      category: 'Power',
      price: 110.00,
      quantity: 4, // Critical low stock
      minStockThreshold: 12,
      location: 'Aisle 3, Shelf E-02',
    },
    {
      id: 'prod-006',
      sku: 'SKU-CAB-CAT6A',
      name: 'Shielded Cat6A 10GbE Bulk Reel 305m',
      description: 'Solid copper 23 AWG S/FTP LSZH CMR flame retardant blue bulk Ethernet spool.',
      category: 'Cabling',
      price: 185.00,
      quantity: 32,
      minStockThreshold: 10,
      location: 'Aisle 4, Bulk Floor 01',
    },
    {
      id: 'prod-007',
      sku: 'SKU-TAG-RFID',
      name: 'AssetTag EPC Gen2 UHF RFID Pack (100x)',
      description: 'Passive printable on-metal EPC Class 1 Gen 2 RFID sticky tags for asset inventory.',
      category: 'Supplies',
      price: 65.00,
      quantity: 0, // Out of stock on purpose
      minStockThreshold: 20,
      location: 'Aisle 2, Bin A-08',
    },
    {
      id: 'prod-008',
      sku: 'SKU-DISP-7IN',
      name: 'VividPanel 7-inch Capacitive Touch HMI',
      description: 'Industrial 1024x600 IPS touchscreen panel with LVDS / HDMI interface.',
      category: 'Electronics',
      price: 145.00,
      quantity: 28,
      minStockThreshold: 10,
      location: 'Aisle 3, Shelf B-05',
    },
  ];

  const insertProduct = db.prepare(`
    INSERT INTO products (id, sku, name, description, category, price, quantity, min_stock_threshold, location, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const now = new Date().toISOString();
  for (const p of seedProducts) {
    insertProduct.run(
      p.id,
      p.sku,
      p.name,
      p.description,
      p.category,
      p.price,
      p.quantity,
      p.minStockThreshold,
      p.location,
      now,
      now
    );
  }
}

export const InventoryDb = {
  createProduct(data: {
    sku: string;
    name: string;
    description: string;
    category: string;
    price: number;
    quantity: number;
    minStockThreshold: number;
    location: string;
  }): Product {
    const id = 'prod-' + Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 6);
    const now = new Date().toISOString();

    const stmt = db.prepare(`
      INSERT INTO products (id, sku, name, description, category, price, quantity, min_stock_threshold, location, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      id,
      data.sku,
      data.name,
      data.description,
      data.category,
      data.price,
      data.quantity,
      data.minStockThreshold,
      data.location,
      now,
      now
    );

    // Initial transaction
    if (data.quantity > 0) {
      this.recordTransaction({
        productId: id,
        productName: data.name,
        delta: data.quantity,
        quantityBefore: 0,
        quantityAfter: data.quantity,
        reason: 'Initial Registration',
      });
    }

    return this.getProductById(id)!;
  },

  getProductById(id: string): Product | null {
    const stmt = db.prepare('SELECT * FROM products WHERE id = ?');
    const row = stmt.get(id);
    return row ? mapProduct(row) : null;
  },

  getProductBySku(sku: string): Product | null {
    const stmt = db.prepare('SELECT * FROM products WHERE sku = ?');
    const row = stmt.get(sku);
    return row ? mapProduct(row) : null;
  },

  getAllProducts(query?: { search?: string; category?: string; lowStockOnly?: boolean }): Product[] {
    let sql = 'SELECT * FROM products WHERE 1=1';
    const params: any[] = [];

    if (query?.category && query.category !== 'All') {
      sql += ' AND category = ?';
      params.push(query.category);
    }

    if (query?.search) {
      sql += ' AND (name LIKE ? OR sku LIKE ? OR description LIKE ?)';
      const term = `%${query.search}%`;
      params.push(term, term, term);
    }

    sql += ' ORDER BY name ASC';
    const stmt = db.prepare(sql);
    const rows = stmt.all(...params);
    const products = rows.map(mapProduct);

    if (query?.lowStockOnly) {
      return products.filter((p: Product) => p.status === 'LOW_STOCK' || p.status === 'OUT_OF_STOCK');
    }
    return products;
  },

  updateQuantity(productId: string, delta: number, reason: string, referenceId?: string): { product: Product; transaction: InventoryTransaction } {
    db.exec('BEGIN IMMEDIATE');
    try {
      const getStmt = db.prepare('SELECT * FROM products WHERE id = ?');
      const row = getStmt.get(productId) as any;
      if (!row) {
        throw new Error(`Product not found with id: ${productId}`);
      }

      const currentQty = Number(row.quantity);
      const newQty = currentQty + delta;
      if (newQty < 0) {
        throw new Error(`Insufficient stock for product ${row.name}. Current: ${currentQty}, Requested reduction: ${Math.abs(delta)}`);
      }

      const now = new Date().toISOString();
      const updateStmt = db.prepare('UPDATE products SET quantity = ?, updated_at = ? WHERE id = ?');
      updateStmt.run(newQty, now, productId);

      const txId = 'tx-' + Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 6);
      const txStmt = db.prepare(`
        INSERT INTO transactions (id, product_id, product_name, delta, quantity_before, quantity_after, reason, reference_id, timestamp)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      txStmt.run(txId, productId, row.name, delta, currentQty, newQty, reason, referenceId || null, now);

      db.exec('COMMIT');

      const updatedProduct = this.getProductById(productId)!;
      const transaction: InventoryTransaction = {
        id: txId,
        productId,
        productName: row.name,
        delta,
        quantityBefore: currentQty,
        quantityAfter: newQty,
        reason,
        referenceId,
        timestamp: now,
      };

      return { product: updatedProduct, transaction };
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  },

  batchUpdateQuantities(
    items: { productId: string; quantityDelta: number }[],
    reason: string,
    orderId?: string
  ): { productId: string; productName: string; previousQuantity: number; newQuantity: number; delta: number }[] {
    db.exec('BEGIN IMMEDIATE');
    try {
      const results: { productId: string; productName: string; previousQuantity: number; newQuantity: number; delta: number }[] = [];
      const now = new Date().toISOString();

      for (const item of items) {
        const getStmt = db.prepare('SELECT * FROM products WHERE id = ?');
        const row = getStmt.get(item.productId) as any;
        if (!row) {
          throw new Error(`Product not found with id: ${item.productId}`);
        }

        const currentQty = Number(row.quantity);
        const newQty = currentQty + item.quantityDelta;
        if (newQty < 0) {
          throw new Error(`Insufficient inventory for ${row.name} (SKU: ${row.sku}). Available: ${currentQty}, Requested: ${Math.abs(item.quantityDelta)}`);
        }

        const updateStmt = db.prepare('UPDATE products SET quantity = ?, updated_at = ? WHERE id = ?');
        updateStmt.run(newQty, now, item.productId);

        const txId = 'tx-' + Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 6);
        const txStmt = db.prepare(`
          INSERT INTO transactions (id, product_id, product_name, delta, quantity_before, quantity_after, reason, reference_id, timestamp)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        txStmt.run(txId, item.productId, row.name, item.quantityDelta, currentQty, newQty, reason, orderId || null, now);

        results.push({
          productId: item.productId,
          productName: row.name,
          previousQuantity: currentQty,
          newQuantity: newQty,
          delta: item.quantityDelta,
        });
      }

      db.exec('COMMIT');
      return results;
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  },

  recordTransaction(data: {
    productId: string;
    productName: string;
    delta: number;
    quantityBefore: number;
    quantityAfter: number;
    reason: string;
    referenceId?: string;
  }): void {
    const txId = 'tx-' + Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 6);
    const now = new Date().toISOString();
    const txStmt = db.prepare(`
      INSERT INTO transactions (id, product_id, product_name, delta, quantity_before, quantity_after, reason, reference_id, timestamp)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    txStmt.run(txId, data.productId, data.productName, data.delta, data.quantityBefore, data.quantityAfter, data.reason, data.referenceId || null, now);
  },

  getTransactions(productId?: string, limit: number = 50): InventoryTransaction[] {
    let sql = 'SELECT * FROM transactions';
    const params: any[] = [];
    if (productId) {
      sql += ' WHERE product_id = ?';
      params.push(productId);
    }
    sql += ' ORDER BY timestamp DESC LIMIT ?';
    params.push(limit);

    const stmt = db.prepare(sql);
    const rows = stmt.all(...params);
    return rows.map((r: any) => ({
      id: r.id,
      productId: r.product_id,
      productName: r.product_name,
      delta: Number(r.delta),
      quantityBefore: Number(r.quantity_before),
      quantityAfter: Number(r.quantity_after),
      reason: r.reason,
      referenceId: r.reference_id || undefined,
      timestamp: r.timestamp,
    }));
  },

  getLowStockAlerts(): LowStockAlert[] {
    const stmt = db.prepare('SELECT * FROM products WHERE quantity <= min_stock_threshold ORDER BY quantity ASC');
    const rows = stmt.all();
    const now = new Date().toISOString();

    return rows.map((r: any) => {
      const qty = Number(r.quantity);
      const threshold = Number(r.min_stock_threshold);
      return {
        productId: r.id,
        sku: r.sku,
        name: r.name,
        category: r.category,
        currentQuantity: qty,
        minStockThreshold: threshold,
        deficit: Math.max(0, threshold - qty),
        severity: qty === 0 ? 'CRITICAL' : 'WARNING',
        timestamp: now,
      };
    });
  },

  getSummary(): InventorySummary {
    const products = this.getAllProducts();
    const categoriesMap = new Map<string, { count: number; units: number; val: number }>();

    let totalUnits = 0;
    let totalValue = 0;
    let lowCount = 0;
    let outCount = 0;

    for (const p of products) {
      totalUnits += p.quantity;
      totalValue += p.quantity * p.price;
      if (p.quantity === 0) outCount++;
      else if (p.quantity <= p.minStockThreshold) lowCount++;

      const c = categoriesMap.get(p.category) || { count: 0, units: 0, val: 0 };
      c.count++;
      c.units += p.quantity;
      c.val += p.quantity * p.price;
      categoriesMap.set(p.category, c);
    }

    const categories: CategorySummary[] = Array.from(categoriesMap.entries()).map(([name, data]) => ({
      category: name,
      count: data.count,
      totalUnits: data.units,
      totalValue: Math.round(data.val * 100) / 100,
    }));

    return {
      totalProducts: products.length,
      totalStockUnits: totalUnits,
      totalInventoryValue: Math.round(totalValue * 100) / 100,
      lowStockCount: lowCount,
      outOfStockCount: outCount,
      categories,
      generatedAt: new Date().toISOString(),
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
