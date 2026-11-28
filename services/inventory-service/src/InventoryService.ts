import { InventoryDb } from './internal/db';
import {
  Product,
  InventoryUpdateResult,
  StockCheckItem,
  AvailabilityResult,
  InventoryDeltaItem,
  BatchUpdateResult,
  LowStockAlert,
  InventorySummary,
  InventoryTransaction,
  RpcLog,
} from './internal/types';

export class InventoryService {
  /**
   * Health ping to verify connectivity.
   */
  static ping(source?: string): string {
    const start = Date.now();
    const caller = source || 'UnknownClient';
    const latency = Date.now() - start;
    InventoryDb.logRpc({
      caller,
      target: 'InventoryService',
      method: 'ping',
      status: 'SUCCESS',
      latencyMs: latency,
      details: 'Health check OK',
    });
    return `InventoryService is healthy (time: ${new Date().toISOString()})`;
  }

  /**
   * Register a new product in the inventory catalog.
   */
  static registerProduct(productData: {
    sku: string;
    name: string;
    description: string;
    category: string;
    price: number;
    quantity: number;
    minStockThreshold: number;
    location: string;
  }): Product {
    const start = Date.now();
    try {
      if (!productData.sku || !productData.name) {
        throw new Error('Product SKU and Name are required');
      }

      const existing = InventoryDb.getProductBySku(productData.sku);
      if (existing) {
        throw new Error(`Product with SKU ${productData.sku} already exists`);
      }

      const raw = InventoryDb.createProduct({
        sku: productData.sku.toUpperCase(),
        name: productData.name,
        description: productData.description || '',
        category: productData.category || 'General',
        price: Number(productData.price) || 0,
        quantity: Math.max(0, Math.floor(Number(productData.quantity) || 0)),
        minStockThreshold: Math.max(0, Math.floor(Number(productData.minStockThreshold) || 5)),
        location: productData.location || 'Warehouse Main',
      });

      const product = Object.assign(new Product(), raw);

      InventoryDb.logRpc({
        caller: 'Frontend/Client',
        target: 'InventoryService',
        method: 'registerProduct',
        status: 'SUCCESS',
        latencyMs: Date.now() - start,
        details: `Registered product ${product.name} (SKU: ${product.sku}) with quantity ${product.quantity}`,
      });

      return product;
    } catch (err: any) {
      InventoryDb.logRpc({
        caller: 'Frontend/Client',
        target: 'InventoryService',
        method: 'registerProduct',
        status: 'FAILED',
        latencyMs: Date.now() - start,
        details: err?.message || 'Failed to register product',
      });
      throw err;
    }
  }

  /**
   * Update stock quantity for a single product (manual adjustment, restock, waste, etc.).
   */
  static updateInventory(
    productId: string,
    quantityDelta: number,
    reason: string
  ): InventoryUpdateResult {
    const start = Date.now();
    try {
      const { product: rawProd, transaction: rawTx } = InventoryDb.updateQuantity(
        productId,
        quantityDelta,
        reason || 'Manual Adjustment'
      );

      const product = Object.assign(new Product(), rawProd);
      const transaction = Object.assign(new InventoryTransaction(), rawTx);

      InventoryDb.logRpc({
        caller: 'Frontend/Client',
        target: 'InventoryService',
        method: 'updateInventory',
        status: 'SUCCESS',
        latencyMs: Date.now() - start,
        details: `Updated ${product.name} delta: ${quantityDelta}, new total: ${product.quantity}`,
      });

      const res = new InventoryUpdateResult();
      res.success = true;
      res.product = product;
      res.transaction = transaction;
      res.message = `Inventory successfully updated for ${product.name}`;
      return res;
    } catch (err: any) {
      InventoryDb.logRpc({
        caller: 'Frontend/Client',
        target: 'InventoryService',
        method: 'updateInventory',
        status: 'FAILED',
        latencyMs: Date.now() - start,
        details: err?.message || 'Failed to update inventory',
      });
      throw err;
    }
  }

  /**
   * Retrieve products with optional filtering.
   */
  static getProducts(query?: {
    search?: string;
    category?: string;
    lowStockOnly?: boolean;
  }): Product[] {
    const rawList = InventoryDb.getAllProducts(query);
    return rawList.map((r) => Object.assign(new Product(), r));
  }

  /**
   * Retrieve a product by its ID.
   */
  static getProductById(productId: string): Product | null {
    const raw = InventoryDb.getProductById(productId);
    return raw ? Object.assign(new Product(), raw) : null;
  }

  /**
   * Check stock availability for multiple line items before placing an order.
   */
  static checkStockAvailability(items: StockCheckItem[]): AvailabilityResult {
    const start = Date.now();
    try {
      const itemResults = items.map((item) => {
        const product = InventoryDb.getProductById(item.productId);
        if (!product) {
          return {
            productId: item.productId,
            productName: 'Unknown Product',
            requested: item.quantity,
            available: 0,
            sufficient: false,
          };
        }
        return {
          productId: item.productId,
          productName: product.name,
          requested: item.quantity,
          available: product.quantity,
          sufficient: product.quantity >= item.quantity,
        };
      });

      const isAvailable = itemResults.every((r) => r.sufficient);
      const message = isAvailable
        ? 'All requested items are in stock'
        : 'One or more items have insufficient inventory';

      InventoryDb.logRpc({
        caller: 'OrderService/Remote',
        target: 'InventoryService',
        method: 'checkStockAvailability',
        status: isAvailable ? 'SUCCESS' : 'SUCCESS',
        latencyMs: Date.now() - start,
        details: `Availability check for ${items.length} items. In-stock: ${isAvailable}`,
      });

      const res = new AvailabilityResult();
      res.isAvailable = isAvailable;
      res.items = itemResults;
      res.message = message;
      return res;
    } catch (err: any) {
      InventoryDb.logRpc({
        caller: 'OrderService/Remote',
        target: 'InventoryService',
        method: 'checkStockAvailability',
        status: 'FAILED',
        latencyMs: Date.now() - start,
        details: err?.message || 'Availability check failed',
      });
      throw err;
    }
  }

  /**
   * Atomically update quantities for multiple products (e.g. order deductions or restorations).
   */
  static updateInventoryQuantities(
    items: InventoryDeltaItem[],
    reason: string,
    orderId?: string
  ): BatchUpdateResult {
    const start = Date.now();
    try {
      const results = InventoryDb.batchUpdateQuantities(items, reason, orderId);

      InventoryDb.logRpc({
        caller: 'OrderService/Remote',
        target: 'InventoryService',
        method: 'updateInventoryQuantities',
        status: 'SUCCESS',
        latencyMs: Date.now() - start,
        details: `Batch updated ${items.length} items (order: ${orderId || 'N/A'}, reason: ${reason})`,
      });

      const res = new BatchUpdateResult();
      res.success = true;
      res.updatedItems = results;
      res.message = `Successfully processed inventory update for ${results.length} items`;
      return res;
    } catch (err: any) {
      InventoryDb.logRpc({
        caller: 'OrderService/Remote',
        target: 'InventoryService',
        method: 'updateInventoryQuantities',
        status: 'FAILED',
        latencyMs: Date.now() - start,
        details: err?.message || 'Batch update failed',
      });
      throw err;
    }
  }

  /**
   * Generate low-stock alerts based on min stock thresholds.
   */
  static generateLowStockAlerts(): LowStockAlert[] {
    const rawList = InventoryDb.getLowStockAlerts();
    return rawList.map((r) => Object.assign(new LowStockAlert(), r));
  }

  /**
   * Get complete inventory summary metrics.
   */
  static getInventorySummary(): InventorySummary {
    const raw = InventoryDb.getSummary();
    const res = Object.assign(new InventorySummary(), raw);
    res.categories = raw.categories;
    return res;
  }

  /**
   * Get transaction history for auditing.
   */
  static getTransactionHistory(
    productId?: string,
    limit: number = 50
  ): InventoryTransaction[] {
    const rawList = InventoryDb.getTransactions(productId, limit);
    return rawList.map((r) => Object.assign(new InventoryTransaction(), r));
  }

  /**
   * Get recent RPC audit logs for monitoring.
   */
  static getRpcAuditLogs(limit: number = 50): RpcLog[] {
    const rawList = InventoryDb.getRpcLogs(limit);
    return rawList.map((r) => Object.assign(new RpcLog(), r));
  }
}
