import { GraftConfig, InventoryService as RemoteInventoryService } from '@graft/npm-stocksync-inventory-service';
import { OrderDb } from './db';

// Configure Graftcode Gateway endpoint for remote inventory service calls
const gatewayHost = process.env.INVENTORY_GATEWAY_WS || 'ws://localhost:8081/ws';
GraftConfig.host = gatewayHost;
GraftConfig.stateless = true;

export const InventoryRemoteClient = {
  /**
   * Health ping to remote Inventory Service via Graftcode
   */
  async ping(): Promise<string> {
    const start = Date.now();
    try {
      const res = await RemoteInventoryService.ping('OrderService');
      const latency = Date.now() - start;
      OrderDb.logRpc({
        caller: 'OrderService',
        target: 'InventoryService',
        method: 'ping',
        status: 'SUCCESS',
        latencyMs: latency,
        details: 'Graftcode RPC ping successful',
      });
      return String(res);
    } catch (err: any) {
      const latency = Date.now() - start;
      OrderDb.logRpc({
        caller: 'OrderService',
        target: 'InventoryService',
        method: 'ping',
        status: 'FAILED',
        latencyMs: latency,
        details: err?.message || 'Graftcode RPC ping failed',
      });
      throw err;
    }
  },

  /**
   * Remotely validate stock availability through Graftcode
   */
  async checkAvailability(items: { productId: string; quantity: number }[]): Promise<any> {
    const start = Date.now();
    try {
      const result: any = await RemoteInventoryService.checkStockAvailability(items as any);
      const latency = Date.now() - start;
      OrderDb.logRpc({
        caller: 'OrderService',
        target: 'InventoryService',
        method: 'checkStockAvailability',
        status: 'SUCCESS',
        latencyMs: latency,
        details: `Checked stock for ${items.length} items. Available: ${result?.isAvailable ?? true}`,
      });
      return result;
    } catch (err: any) {
      const latency = Date.now() - start;
      OrderDb.logRpc({
        caller: 'OrderService',
        target: 'InventoryService',
        method: 'checkStockAvailability',
        status: 'FAILED',
        latencyMs: latency,
        details: err?.message || 'Remote stock check failed',
      });
      throw err;
    }
  },

  /**
   * Remotely fetch product details through Graftcode
   */
  async getProduct(productId: string): Promise<any> {
    const start = Date.now();
    try {
      const product = await RemoteInventoryService.getProductById(productId);
      const latency = Date.now() - start;
      OrderDb.logRpc({
        caller: 'OrderService',
        target: 'InventoryService',
        method: 'getProductById',
        status: 'SUCCESS',
        latencyMs: latency,
        details: `Retrieved product ${productId}`,
      });
      return product;
    } catch (err: any) {
      const latency = Date.now() - start;
      OrderDb.logRpc({
        caller: 'OrderService',
        target: 'InventoryService',
        method: 'getProductById',
        status: 'FAILED',
        latencyMs: latency,
        details: err?.message || 'Remote getProductById failed',
      });
      throw err;
    }
  },

  /**
   * Remotely update inventory quantities through Graftcode (deductions / restorations)
   */
  async updateQuantities(
    items: { productId: string; quantityDelta: number }[],
    reason: string,
    orderId: string
  ): Promise<any> {
    const start = Date.now();
    try {
      const result = await RemoteInventoryService.updateInventoryQuantities(items as any, reason, orderId);
      const latency = Date.now() - start;
      OrderDb.logRpc({
        caller: 'OrderService',
        target: 'InventoryService',
        method: 'updateInventoryQuantities',
        status: 'SUCCESS',
        latencyMs: latency,
        details: `Updated ${items.length} items (order: ${orderId}, reason: ${reason})`,
      });
      return result;
    } catch (err: any) {
      const latency = Date.now() - start;
      OrderDb.logRpc({
        caller: 'OrderService',
        target: 'InventoryService',
        method: 'updateInventoryQuantities',
        status: 'FAILED',
        latencyMs: latency,
        details: err?.message || 'Remote inventory update failed',
      });
      throw err;
    }
  },
};
