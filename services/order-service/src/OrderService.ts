import { OrderDb } from './internal/db';
import {
  Order,
  CreateOrderInput,
  OrderCancellationResult,
  OrderMetrics,
  RpcLog,
  OrderStatus,
  StockValidationItem,
  StockValidationResult,
  InventoryUpdateReqItem,
  InventoryUpdateResult,
  OrderQuery,
} from './internal/types';

function getInventoryClient() {
  // Lazy require so module analysis remains purely declarative
  return require('./internal/inventoryClient').InventoryRemoteClient;
}

export class OrderService {
  /**
   * Health ping to verify connectivity.
   */
  static async ping(source?: string): Promise<string> {
    const start = Date.now();
    const caller = source || 'UnknownClient';
    const latency = Date.now() - start;
    OrderDb.logRpc({
      caller,
      target: 'OrderService',
      method: 'ping',
      status: 'SUCCESS',
      latencyMs: latency,
      details: 'Health check OK',
    });
    return `OrderService is healthy (time: ${new Date().toISOString()})`;
  }

  /**
   * Validate stock availability remotely by invoking InventoryService via Graftcode.
   */
  static async validateStockAvailabilityRemotely(
    items: StockValidationItem[]
  ): Promise<StockValidationResult> {
    const start = Date.now();
    try {
      const client = getInventoryClient();
      const raw = await client.checkAvailability(items);
      const isAvailable = Boolean(raw?.isAvailable ?? true);
      const message = String(raw?.message || (isAvailable ? 'All items in stock' : 'Insufficient stock'));
      const itemsList = Array.isArray(raw?.items)
        ? raw.items.map((i: any) => ({
            productId: String(i.productId || ''),
            productName: String(i.productName || ''),
            requested: Number(i.requested) || 0,
            available: Number(i.available) || 0,
            sufficient: Boolean(i.sufficient),
          }))
        : [];

      return {
        isAvailable,
        message,
        items: itemsList,
      };
    } catch (err: any) {
      OrderDb.logRpc({
        caller: 'OrderService',
        target: 'InventoryService',
        method: 'validateStockAvailabilityRemotely',
        status: 'FAILED',
        latencyMs: Date.now() - start,
        details: err?.message || 'Remote validation call failed',
      });
      throw err;
    }
  }

  /**
   * Request remote inventory quantity updates from InventoryService via Graftcode.
   */
  static async requestInventoryUpdatesRemotely(
    items: InventoryUpdateReqItem[],
    action: string,
    orderId: string
  ): Promise<InventoryUpdateResult> {
    const client = getInventoryClient();
    const raw = await client.updateQuantities(items, action, orderId);
    const success = Boolean(raw?.success ?? true);
    const message = String(raw?.message || 'Inventory update complete');
    const updated = Array.isArray(raw?.updatedItems)
      ? raw.updatedItems.map((u: any) => ({
          productId: String(u.productId || ''),
          productName: String(u.productName || ''),
          previousQuantity: Number(u.previousQuantity) || 0,
          newQuantity: Number(u.newQuantity) || 0,
          delta: Number(u.delta) || 0,
        }))
      : [];

    return {
      success,
      message,
      updatedItems: updated,
    };
  }

  /**
   * Create an order:
   * 1. Remotely validate stock on InventoryService via Graftcode
   * 2. Fetch product pricing remotely via Graftcode
   * 3. Remotely deduct inventory on InventoryService via Graftcode
   * 4. Persist order in local Order DB
   */
  static async createOrder(orderData: CreateOrderInput): Promise<Order> {
    const start = Date.now();
    try {
      if (!orderData.customerName || !orderData.customerEmail) {
        throw new Error('Customer Name and Email are required');
      }
      if (!orderData.items || orderData.items.length === 0) {
        throw new Error('Order must contain at least one line item');
      }

      const client = getInventoryClient();

      // Step 1: Validate stock remotely via Graftcode
      const availability = await client.checkAvailability(orderData.items);
      if (!availability.isAvailable) {
        const unavailable = (availability.items || [])
          .filter((i: any) => !i.sufficient)
          .map((i: any) => `${i.productName || i.productId} (requested: ${i.requested}, available: ${i.available})`)
          .join(', ');
        throw new Error(`Insufficient stock for items: ${unavailable}`);
      }

      // Step 2: Fetch product details remotely for accurate price and name
      const orderItemsToCreate: {
        productId: string;
        productName: string;
        unitPrice: number;
        quantity: number;
        subtotal: number;
      }[] = [];

      for (const item of orderData.items) {
        const product = await client.getProduct(item.productId);
        if (!product) {
          throw new Error(`Product ${item.productId} not found during order processing`);
        }
        const unitPrice = Number(product.price) || 0;
        const subtotal = Math.round(unitPrice * item.quantity * 100) / 100;
        orderItemsToCreate.push({
          productId: item.productId,
          productName: product.name,
          unitPrice,
          quantity: item.quantity,
          subtotal,
        });
      }

      // Step 3: Remotely deduct stock via Graftcode
      const deductionDeltas = orderData.items.map((i) => ({
        productId: i.productId,
        quantityDelta: -Math.abs(i.quantity),
      }));

      const tempOrderId = 'ord-pre-' + Date.now().toString(36);
      await client.updateQuantities(
        deductionDeltas,
        `Order Creation for ${orderData.customerName}`,
        tempOrderId
      );

      // Step 4: Persist confirmed order in database
      const order = OrderDb.createOrder({
        customerName: orderData.customerName,
        customerEmail: orderData.customerEmail,
        shippingAddress: orderData.shippingAddress || 'Standard Warehouse Delivery',
        status: 'CONFIRMED',
        notes: orderData.notes,
        items: orderItemsToCreate,
      });

      OrderDb.logRpc({
        caller: 'Frontend/Client',
        target: 'OrderService',
        method: 'createOrder',
        status: 'SUCCESS',
        latencyMs: Date.now() - start,
        details: `Created order ${order.orderNumber} for ${order.customerName} ($${order.totalAmount})`,
      });

      return order;
    } catch (err: any) {
      OrderDb.logRpc({
        caller: 'Frontend/Client',
        target: 'OrderService',
        method: 'createOrder',
        status: 'FAILED',
        latencyMs: Date.now() - start,
        details: err?.message || 'Order creation failed',
      });
      throw err;
    }
  }

  /**
   * Retrieve all orders with optional filter.
   */
  static async getOrders(query?: OrderQuery): Promise<Order[]> {
    return OrderDb.getAllOrders(query);
  }

  /**
   * Retrieve order detail by ID.
   */
  static async getOrderById(orderId: string): Promise<Order | null> {
    return OrderDb.getOrderById(orderId);
  }

  /**
   * Update order status across lifecycle (CONFIRMED -> PROCESSING -> SHIPPED -> DELIVERED).
   */
  static async updateOrderStatus(orderId: string, status: string): Promise<Order> {
    const start = Date.now();
    try {
      const updated = OrderDb.updateOrderStatus(orderId, status as OrderStatus);

      OrderDb.logRpc({
        caller: 'Frontend/Client',
        target: 'OrderService',
        method: 'updateOrderStatus',
        status: 'SUCCESS',
        latencyMs: Date.now() - start,
        details: `Updated order ${orderId} status to ${status}`,
      });

      return updated;
    } catch (err: any) {
      OrderDb.logRpc({
        caller: 'Frontend/Client',
        target: 'OrderService',
        method: 'updateOrderStatus',
        status: 'FAILED',
        latencyMs: Date.now() - start,
        details: err?.message || 'Failed to update order status',
      });
      throw err;
    }
  }

  /**
   * Cancel order and remotely restore stock on InventoryService via Graftcode.
   */
  static async cancelOrder(orderId: string, reason: string): Promise<OrderCancellationResult> {
    const start = Date.now();
    try {
      const order = OrderDb.getOrderById(orderId);
      if (!order) {
        throw new Error(`Order ${orderId} does not exist`);
      }

      if (order.status === 'CANCELLED') {
        throw new Error(`Order ${order.orderNumber} is already cancelled`);
      }
      if (order.status === 'DELIVERED') {
        throw new Error(`Delivered orders cannot be cancelled directly`);
      }

      const previousStatus = order.status;

      // Prepare restoration items
      const restorationItems = order.items.map((i) => ({
        productId: i.productId,
        quantityDelta: Math.abs(i.quantity),
      }));

      // Remote stock restoration via Graftcode
      const client = getInventoryClient();
      await client.updateQuantities(
        restorationItems,
        `Stock Restoration: Order ${order.orderNumber} Cancelled (${reason || 'Customer Request'})`,
        order.id
      );

      // Update order status in database
      OrderDb.updateOrderStatus(order.id, 'CANCELLED');

      const restoredInfo = order.items.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
      }));

      OrderDb.logRpc({
        caller: 'Frontend/Client',
        target: 'OrderService',
        method: 'cancelOrder',
        status: 'SUCCESS',
        latencyMs: Date.now() - start,
        details: `Cancelled order ${order.orderNumber} and restored ${restorationItems.length} products to inventory`,
      });

      return {
        success: true,
        orderId: order.id,
        orderNumber: order.orderNumber,
        previousStatus,
        newStatus: 'CANCELLED',
        restoredItems: restoredInfo,
        message: `Order ${order.orderNumber} cancelled successfully. Stock has been restored remotely.`,
      };
    } catch (err: any) {
      OrderDb.logRpc({
        caller: 'Frontend/Client',
        target: 'OrderService',
        method: 'cancelOrder',
        status: 'FAILED',
        latencyMs: Date.now() - start,
        details: err?.message || 'Order cancellation failed',
      });
      throw err;
    }
  }

  /**
   * Get overall order statistics and KPIs.
   */
  static async getOrderMetrics(): Promise<OrderMetrics> {
    return OrderDb.getMetrics();
  }

  /**
   * Get RPC audit logs for monitoring.
   */
  static async getRpcAuditLogs(limit: number = 50): Promise<RpcLog[]> {
    return OrderDb.getRpcLogs(limit);
  }
}
