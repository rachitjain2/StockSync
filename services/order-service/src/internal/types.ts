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

export interface StockValidationItem {
  productId: string;
  quantity: number;
}

export interface StockValidationItemResult {
  productId: string;
  productName: string;
  requested: number;
  available: number;
  sufficient: boolean;
}

export interface StockValidationResult {
  isAvailable: boolean;
  message: string;
  items: StockValidationItemResult[];
}

export interface InventoryUpdateReqItem {
  productId: string;
  quantityDelta: number;
}

export interface InventoryUpdatedItemResult {
  productId: string;
  productName: string;
  previousQuantity: number;
  newQuantity: number;
  delta: number;
}

export interface InventoryUpdateResult {
  success: boolean;
  message: string;
  updatedItems: InventoryUpdatedItemResult[];
}

export interface CreateOrderItemInput {
  productId: string;
  quantity: number;
}

export interface CreateOrderInput {
  customerName: string;
  customerEmail: string;
  shippingAddress: string;
  items: CreateOrderItemInput[];
  notes?: string;
}

export interface RestoredItemInfo {
  productId: string;
  quantity: number;
}

export interface OrderCancellationResult {
  success: boolean;
  orderId: string;
  orderNumber: string;
  previousStatus: OrderStatus;
  newStatus: OrderStatus;
  restoredItems: RestoredItemInfo[];
  message: string;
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

export interface OrderQuery {
  status?: string;
  search?: string;
  limit?: number;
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
