export interface Product {
  id: string;
  sku: string;
  name: string;
  description: string;
  category: string;
  price: number;
  quantity: number;
  minStockThreshold: number;
  location: string;
  status: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
  createdAt: string;
  updatedAt: string;
}

export interface InventoryTransaction {
  id: string;
  productId: string;
  productName: string;
  delta: number;
  quantityBefore: number;
  quantityAfter: number;
  reason: string;
  referenceId?: string;
  timestamp: string;
}

export interface LowStockAlert {
  productId: string;
  sku: string;
  name: string;
  category: string;
  currentQuantity: number;
  minStockThreshold: number;
  deficit: number;
  severity: 'CRITICAL' | 'WARNING';
  timestamp: string;
}

export interface CategorySummary {
  category: string;
  count: number;
  totalUnits: number;
  totalValue: number;
}

export interface InventorySummary {
  totalProducts: number;
  totalStockUnits: number;
  totalInventoryValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  categories: CategorySummary[];
  generatedAt: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED';

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  status: OrderStatus;
  totalAmount: number;
  totalItems: number;
  items: OrderItem[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderMetrics {
  totalOrders: number;
  totalRevenue: number;
  confirmedOrders: number;
  processingOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  averageOrderValue: number;
}

export interface OrderCancellationResult {
  success: boolean;
  orderId: string;
  orderNumber: string;
  previousStatus: OrderStatus;
  newStatus: OrderStatus;
  restoredItems: { productId: string; quantity: number }[];
  message: string;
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

export interface LowStockAnalytics {
  criticalAlertsCount: number;
  warningAlertsCount: number;
  totalDeficitUnits: number;
  estimatedRestockCost: number;
  itemsNeedingAttention: {
    productId: string;
    name: string;
    category: string;
    currentStock: number;
    minThreshold: number;
    deficit: number;
    severity: 'CRITICAL' | 'WARNING';
  }[];
}

export interface DashboardAnalytics {
  inventory: {
    totalProducts: number;
    totalStockUnits: number;
    totalValue: number;
    lowStockCount: number;
    outOfStockCount: number;
    healthyCount: number;
    categories: { category: string; units: number; value: number }[];
  };
  orders: OrderMetrics;
  demand: ProductDemandAnalysis[];
  lowStock: LowStockAnalytics;
  revenue: {
    totalRevenue: number;
    periodDays: number;
    dailyTrend: DailyRevenuePoint[];
    topCategories: CategoryRevenue[];
    projectedMonthlyRunRate: number;
  };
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

export interface ServiceGatewayStatus {
  name: string;
  port: number;
  wsUrl: string;
  visionUrl: string;
  mcpUrl: string;
  status: 'ONLINE' | 'OFFLINE';
  lastPingMs: number;
  checkedAt: string;
}
