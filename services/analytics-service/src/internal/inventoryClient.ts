import { GraftConfig, InventoryService as RemoteInventoryService } from '@graft/npm-stocksync-inventory-service';
import { AnalyticsDb } from './db';

const gatewayHost = process.env.INVENTORY_GATEWAY_WS || 'ws://localhost:8081/ws';
GraftConfig.host = gatewayHost;
GraftConfig.stateless = true;

export const InventoryRemoteClient = {
  async getSummary(): Promise<any> {
    const start = Date.now();
    try {
      const summary = await RemoteInventoryService.getInventorySummary();
      const latency = Date.now() - start;
      AnalyticsDb.logRpc({
        caller: 'AnalyticsService',
        target: 'InventoryService',
        method: 'getInventorySummary',
        status: 'SUCCESS',
        latencyMs: latency,
        details: 'Retrieved inventory summary via Graftcode',
      });
      return summary;
    } catch (err: any) {
      const latency = Date.now() - start;
      AnalyticsDb.logRpc({
        caller: 'AnalyticsService',
        target: 'InventoryService',
        method: 'getInventorySummary',
        status: 'FAILED',
        latencyMs: latency,
        details: err?.message || 'Failed to retrieve inventory summary',
      });
      throw err;
    }
  },

  async getProducts(): Promise<any[]> {
    const start = Date.now();
    try {
      const products = await RemoteInventoryService.getProducts();
      const latency = Date.now() - start;
      AnalyticsDb.logRpc({
        caller: 'AnalyticsService',
        target: 'InventoryService',
        method: 'getProducts',
        status: 'SUCCESS',
        latencyMs: latency,
        details: `Retrieved ${products?.length || 0} products via Graftcode`,
      });
      return products || [];
    } catch (err: any) {
      const latency = Date.now() - start;
      AnalyticsDb.logRpc({
        caller: 'AnalyticsService',
        target: 'InventoryService',
        method: 'getProducts',
        status: 'FAILED',
        latencyMs: latency,
        details: err?.message || 'Failed to retrieve products',
      });
      throw err;
    }
  },

  async getLowStockAlerts(): Promise<any[]> {
    const start = Date.now();
    try {
      const alerts = await RemoteInventoryService.generateLowStockAlerts();
      const latency = Date.now() - start;
      AnalyticsDb.logRpc({
        caller: 'AnalyticsService',
        target: 'InventoryService',
        method: 'generateLowStockAlerts',
        status: 'SUCCESS',
        latencyMs: latency,
        details: `Retrieved ${alerts?.length || 0} low-stock alerts via Graftcode`,
      });
      return alerts || [];
    } catch (err: any) {
      const latency = Date.now() - start;
      AnalyticsDb.logRpc({
        caller: 'AnalyticsService',
        target: 'InventoryService',
        method: 'generateLowStockAlerts',
        status: 'FAILED',
        latencyMs: latency,
        details: err?.message || 'Failed to retrieve low-stock alerts',
      });
      throw err;
    }
  },
};
