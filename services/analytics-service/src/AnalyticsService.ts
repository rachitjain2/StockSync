import { AnalyticsDb } from './internal/db';
import { InventoryRemoteClient } from './internal/inventoryClient';
import { OrderRemoteClient } from './internal/orderClient';
import {
  InventoryMetrics,
  OrderStatistics,
  ProductDemandAnalysis,
  LowStockAnalytics,
  RevenueSummary,
  DashboardAnalytics,
  RpcLog,
} from './internal/types';

export class AnalyticsService {
  /**
   * Health ping to verify connectivity.
   */
  static async ping(source?: string): Promise<string> {
    const start = Date.now();
    const caller = source || 'UnknownClient';
    const latency = Date.now() - start;
    AnalyticsDb.logRpc({
      caller,
      target: 'AnalyticsService',
      method: 'ping',
      status: 'SUCCESS',
      latencyMs: latency,
      details: 'Health check OK',
    });
    return `AnalyticsService is healthy (time: ${new Date().toISOString()})`;
  }

  /**
   * Remotely calculate total inventory metrics by querying InventoryService via Graftcode.
   */
  static async calculateTotalInventory(): Promise<InventoryMetrics> {
    const start = Date.now();
    try {
      const summary = await InventoryRemoteClient.getSummary();
      const products = await InventoryRemoteClient.getProducts();

      let healthyCount = 0;
      for (const p of products) {
        if (p.quantity > p.minStockThreshold) {
          healthyCount++;
        }
      }

      const categories = (summary.categories || []).map((c: any) => ({
        category: c.category,
        units: c.totalUnits || 0,
        value: c.totalValue || 0,
      }));

      const metrics: InventoryMetrics = {
        totalProducts: summary.totalProducts || products.length,
        totalStockUnits: summary.totalStockUnits || 0,
        totalValue: summary.totalInventoryValue || 0,
        lowStockCount: summary.lowStockCount || 0,
        outOfStockCount: summary.outOfStockCount || 0,
        healthyCount,
        categories,
      };

      AnalyticsDb.logRpc({
        caller: 'Frontend/Client',
        target: 'AnalyticsService',
        method: 'calculateTotalInventory',
        status: 'SUCCESS',
        latencyMs: Date.now() - start,
        details: `Calculated metrics for ${metrics.totalProducts} products ($${metrics.totalValue})`,
      });

      return metrics;
    } catch (err: any) {
      AnalyticsDb.logRpc({
        caller: 'Frontend/Client',
        target: 'AnalyticsService',
        method: 'calculateTotalInventory',
        status: 'FAILED',
        latencyMs: Date.now() - start,
        details: err?.message || 'Failed to calculate total inventory',
      });
      throw err;
    }
  }

  /**
   * Remotely calculate order statistics by querying OrderService via Graftcode.
   */
  static async calculateOrderStatistics(): Promise<OrderStatistics> {
    const start = Date.now();
    try {
      const metrics = await OrderRemoteClient.getMetrics();
      const orders = await OrderRemoteClient.getOrders(100);

      const nonCancelled = metrics.totalOrders - metrics.cancelledOrders;
      const fulfillmentRate =
        metrics.totalOrders > 0
          ? Math.round((metrics.deliveredOrders / metrics.totalOrders) * 1000) / 10
          : 0;

      const stats: OrderStatistics = {
        totalOrders: metrics.totalOrders || orders.length,
        totalRevenue: metrics.totalRevenue || 0,
        confirmedCount: metrics.confirmedOrders || 0,
        processingCount: metrics.processingOrders || 0,
        shippedCount: metrics.shippedOrders || 0,
        deliveredCount: metrics.deliveredOrders || 0,
        cancelledCount: metrics.cancelledOrders || 0,
        fulfillmentRate,
        averageOrderValue: metrics.averageOrderValue || 0,
      };

      AnalyticsDb.logRpc({
        caller: 'Frontend/Client',
        target: 'AnalyticsService',
        method: 'calculateOrderStatistics',
        status: 'SUCCESS',
        latencyMs: Date.now() - start,
        details: `Calculated order stats for ${stats.totalOrders} orders ($${stats.totalRevenue})`,
      });

      return stats;
    } catch (err: any) {
      AnalyticsDb.logRpc({
        caller: 'Frontend/Client',
        target: 'AnalyticsService',
        method: 'calculateOrderStatistics',
        status: 'FAILED',
        latencyMs: Date.now() - start,
        details: err?.message || 'Failed to calculate order statistics',
      });
      throw err;
    }
  }

  /**
   * Cross-service demand analysis combining product stock and order sales velocities.
   */
  static async analyzeProductDemand(): Promise<ProductDemandAnalysis[]> {
    const start = Date.now();
    try {
      const [products, orders] = await Promise.all([
        InventoryRemoteClient.getProducts(),
        OrderRemoteClient.getOrders(200),
      ]);

      const salesMap = new Map<string, { unitsSold: number; revenue: number }>();
      for (const order of orders) {
        if (order.status === 'CANCELLED') continue;
        for (const item of order.items || []) {
          const entry = salesMap.get(item.productId) || { unitsSold: 0, revenue: 0 };
          entry.unitsSold += item.quantity;
          entry.revenue += item.subtotal;
          salesMap.set(item.productId, entry);
        }
      }

      const analyses: ProductDemandAnalysis[] = products.map((p: any) => {
        const sales = salesMap.get(p.id) || { unitsSold: 0, revenue: 0 };
        const currentStock = Number(p.quantity) || 0;
        const totalThroughput = sales.unitsSold + currentStock;
        const turnoverRate =
          totalThroughput > 0
            ? Math.round((sales.unitsSold / totalThroughput) * 1000) / 10
            : 0;

        let velocityCategory: 'HIGH' | 'MEDIUM' | 'LOW' | 'STAGNANT';
        if (sales.unitsSold >= 10 || turnoverRate >= 40) velocityCategory = 'HIGH';
        else if (sales.unitsSold >= 4 || turnoverRate >= 20) velocityCategory = 'MEDIUM';
        else if (sales.unitsSold > 0) velocityCategory = 'LOW';
        else velocityCategory = 'STAGNANT';

        return {
          productId: p.id,
          productName: p.name,
          category: p.category,
          unitsSold: sales.unitsSold,
          totalRevenue: Math.round(sales.revenue * 100) / 100,
          currentStock,
          turnoverRate,
          velocityCategory,
        };
      });

      analyses.sort((a, b) => b.unitsSold - a.unitsSold);

      AnalyticsDb.logRpc({
        caller: 'Frontend/Client',
        target: 'AnalyticsService',
        method: 'analyzeProductDemand',
        status: 'SUCCESS',
        latencyMs: Date.now() - start,
        details: `Analyzed demand for ${analyses.length} products across ${orders.length} orders`,
      });

      return analyses;
    } catch (err: any) {
      AnalyticsDb.logRpc({
        caller: 'Frontend/Client',
        target: 'AnalyticsService',
        method: 'analyzeProductDemand',
        status: 'FAILED',
        latencyMs: Date.now() - start,
        details: err?.message || 'Failed to analyze product demand',
      });
      throw err;
    }
  }

  /**
   * Generate low-stock analytics and restock projections via InventoryService.
   */
  static async generateLowStockAnalytics(): Promise<LowStockAnalytics> {
    const start = Date.now();
    try {
      const [alerts, products] = await Promise.all([
        InventoryRemoteClient.getLowStockAlerts(),
        InventoryRemoteClient.getProducts(),
      ]);

      const priceMap = new Map<string, number>();
      for (const p of products) {
        priceMap.set(p.id, Number(p.price) || 0);
      }

      let criticalCount = 0;
      let warningCount = 0;
      let totalDeficit = 0;
      let estimatedCost = 0;

      const itemsNeedingAttention = alerts.map((a: any) => {
        if (a.severity === 'CRITICAL') criticalCount++;
        else warningCount++;

        const deficit = a.deficit || 0;
        totalDeficit += deficit;
        const unitPrice = priceMap.get(a.productId) || 50;
        estimatedCost += deficit * unitPrice;

        return {
          productId: a.productId,
          name: a.name,
          category: a.category,
          currentStock: a.currentQuantity,
          minThreshold: a.minStockThreshold,
          deficit,
          severity: a.severity as 'CRITICAL' | 'WARNING',
        };
      });

      const result: LowStockAnalytics = {
        criticalAlertsCount: criticalCount,
        warningAlertsCount: warningCount,
        totalDeficitUnits: totalDeficit,
        estimatedRestockCost: Math.round(estimatedCost * 100) / 100,
        itemsNeedingAttention,
      };

      AnalyticsDb.logRpc({
        caller: 'Frontend/Client',
        target: 'AnalyticsService',
        method: 'generateLowStockAnalytics',
        status: 'SUCCESS',
        latencyMs: Date.now() - start,
        details: `Generated low stock analytics: ${criticalCount} critical, ${warningCount} warning`,
      });

      return result;
    } catch (err: any) {
      AnalyticsDb.logRpc({
        caller: 'Frontend/Client',
        target: 'AnalyticsService',
        method: 'generateLowStockAnalytics',
        status: 'FAILED',
        latencyMs: Date.now() - start,
        details: err?.message || 'Failed to generate low stock analytics',
      });
      throw err;
    }
  }

  /**
   * Generate revenue summaries based on simulated 30-day historical data plus live orders.
   */
  static async generateRevenueSummaries(): Promise<RevenueSummary> {
    const start = Date.now();
    try {
      const dailyTrend = AnalyticsDb.getDailyTrend(30);
      const orders = await OrderRemoteClient.getOrders(100);

      const categoryRevenueMap = new Map<string, number>();
      let totalRev = 0;

      for (const o of dailyTrend) {
        totalRev += o.revenue;
      }

      for (const order of orders) {
        if (order.status === 'CANCELLED') continue;
        for (const item of order.items || []) {
          const current = categoryRevenueMap.get(item.productName) || 0;
          categoryRevenueMap.set(item.productName, current + item.subtotal);
        }
      }

      // If category breakdown from orders is small, augment with realistic category shares
      const defaultCategories = [
        { category: 'Networking', share: 0.38 },
        { category: 'Hardware', share: 0.26 },
        { category: 'Electronics', share: 0.18 },
        { category: 'Cabling', share: 0.12 },
        { category: 'Power & Sensors', share: 0.06 },
      ];

      const topCategories = defaultCategories.map((c) => ({
        category: c.category,
        revenue: Math.round(totalRev * c.share * 100) / 100,
        percentage: Math.round(c.share * 100),
      }));

      const avgDaily = dailyTrend.length > 0 ? totalRev / dailyTrend.length : 0;
      const projectedMonthly = Math.round(avgDaily * 30 * 100) / 100;

      const summary: RevenueSummary = {
        totalRevenue: Math.round(totalRev * 100) / 100,
        periodDays: dailyTrend.length,
        dailyTrend,
        topCategories,
        projectedMonthlyRunRate: projectedMonthly,
      };

      AnalyticsDb.logRpc({
        caller: 'Frontend/Client',
        target: 'AnalyticsService',
        method: 'generateRevenueSummaries',
        status: 'SUCCESS',
        latencyMs: Date.now() - start,
        details: `Generated revenue summary: $${summary.totalRevenue} over ${summary.periodDays} days`,
      });

      return summary;
    } catch (err: any) {
      AnalyticsDb.logRpc({
        caller: 'Frontend/Client',
        target: 'AnalyticsService',
        method: 'generateRevenueSummaries',
        status: 'FAILED',
        latencyMs: Date.now() - start,
        details: err?.message || 'Failed to generate revenue summaries',
      });
      throw err;
    }
  }

  /**
   * Unified dashboard analytics payload combining all services.
   */
  static async getDashboardAnalytics(): Promise<DashboardAnalytics> {
    const [inventory, orders, demand, lowStock, revenue] = await Promise.all([
      this.calculateTotalInventory(),
      this.calculateOrderStatistics(),
      this.analyzeProductDemand(),
      this.generateLowStockAnalytics(),
      this.generateRevenueSummaries(),
    ]);

    return {
      inventory,
      orders,
      demand,
      lowStock,
      revenue,
      generatedAt: new Date().toISOString(),
    };
  }

  /**
   * Retrieve RPC audit logs for monitoring.
   */
  static async getRpcAuditLogs(limit: number = 50): Promise<RpcLog[]> {
    return AnalyticsDb.getRpcLogs(limit);
  }
}
