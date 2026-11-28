export interface CategoryMetric {
  category: string;
  units: number;
  value: number;
}

export interface InventoryMetrics {
  totalProducts: number;
  totalStockUnits: number;
  totalValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  healthyCount: number;
  categories: CategoryMetric[];
}

export interface OrderStatistics {
  totalOrders: number;
  totalRevenue: number;
  confirmedCount: number;
  processingCount: number;
  shippedCount: number;
  deliveredCount: number;
  cancelledCount: number;
  fulfillmentRate: number;
  averageOrderValue: number;
}

export interface ProductDemandAnalysis {
  productId: string;
  productName: string;
  category: string;
  unitsSold: number;
  totalRevenue: number;
  currentStock: number;
  turnoverRate: number;
  velocityCategory: 'HIGH' | 'MEDIUM' | 'LOW' | 'STAGNANT';
}

export interface LowStockAttentionItem {
  productId: string;
  name: string;
  category: string;
  currentStock: number;
  minThreshold: number;
  deficit: number;
  severity: 'CRITICAL' | 'WARNING';
}

export interface LowStockAnalytics {
  criticalAlertsCount: number;
  warningAlertsCount: number;
  totalDeficitUnits: number;
  estimatedRestockCost: number;
  itemsNeedingAttention: LowStockAttentionItem[];
}

export interface DailyRevenuePoint {
  date: string;
  revenue: number;
  ordersCount: number;
}

export interface CategoryRevenue {
  category: string;
  revenue: number;
  percentage: number;
}

export interface RevenueSummary {
  totalRevenue: number;
  periodDays: number;
  dailyTrend: DailyRevenuePoint[];
  topCategories: CategoryRevenue[];
  projectedMonthlyRunRate: number;
}

export interface DashboardAnalytics {
  inventory: InventoryMetrics;
  orders: OrderStatistics;
  demand: ProductDemandAnalysis[];
  lowStock: LowStockAnalytics;
  revenue: RevenueSummary;
  generatedAt: string;
}

export interface RpcLog {
  id: string;
  timestamp: string;
  caller: string;
  target: string;
  method: string;
  status: 'SUCCESS' | 'FAILED';
  latencyMs: number;
  details: string;
}
