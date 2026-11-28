import { GraftConfig, OrderService as RemoteOrderService } from '@graft/npm-stocksync-order-service';
import { AnalyticsDb } from './db';

const gatewayHost = process.env.ORDER_GATEWAY_WS || 'ws://localhost:8082/ws';
GraftConfig.host = gatewayHost;
GraftConfig.stateless = true;

export const OrderRemoteClient = {
  async getMetrics(): Promise<any> {
    const start = Date.now();
    try {
      const metrics = await RemoteOrderService.getOrderMetrics();
      const latency = Date.now() - start;
      AnalyticsDb.logRpc({
        caller: 'AnalyticsService',
        target: 'OrderService',
        method: 'getOrderMetrics',
        status: 'SUCCESS',
        latencyMs: latency,
        details: 'Retrieved order metrics via Graftcode',
      });
      return metrics;
    } catch (err: any) {
      const latency = Date.now() - start;
      AnalyticsDb.logRpc({
        caller: 'AnalyticsService',
        target: 'OrderService',
        method: 'getOrderMetrics',
        status: 'FAILED',
        latencyMs: latency,
        details: err?.message || 'Failed to retrieve order metrics',
      });
      throw err;
    }
  },

  async getOrders(limit: number = 100): Promise<any[]> {
    const start = Date.now();
    try {
      const orders = await RemoteOrderService.getOrders({ limit } as any);
      const latency = Date.now() - start;
      AnalyticsDb.logRpc({
        caller: 'AnalyticsService',
        target: 'OrderService',
        method: 'getOrders',
        status: 'SUCCESS',
        latencyMs: latency,
        details: `Retrieved ${orders?.length || 0} orders via Graftcode`,
      });
      return orders || [];
    } catch (err: any) {
      const latency = Date.now() - start;
      AnalyticsDb.logRpc({
        caller: 'AnalyticsService',
        target: 'OrderService',
        method: 'getOrders',
        status: 'FAILED',
        latencyMs: latency,
        details: err?.message || 'Failed to retrieve orders',
      });
      throw err;
    }
  },
};
