export class Product {
  id: string = '';
  sku: string = '';
  name: string = '';
  description: string = '';
  category: string = '';
  price: number = 0;
  quantity: number = 0;
  minStockThreshold: number = 0;
  location: string = '';
  status: 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK' = 'IN_STOCK';
  createdAt: string = '';
  updatedAt: string = '';
}

export class InventoryTransaction {
  id: string = '';
  productId: string = '';
  productName: string = '';
  delta: number = 0;
  quantityBefore: number = 0;
  quantityAfter: number = 0;
  reason: string = '';
  referenceId?: string;
  timestamp: string = '';
}

export class StockCheckItem {
  productId: string = '';
  quantity: number = 0;
}

export class AvailabilityItemResult {
  productId: string = '';
  productName: string = '';
  requested: number = 0;
  available: number = 0;
  sufficient: boolean = false;
}

export class AvailabilityResult {
  isAvailable: boolean = false;
  items: AvailabilityItemResult[] = [];
  message: string = '';
}

export class InventoryDeltaItem {
  productId: string = '';
  quantityDelta: number = 0;
}

export class BatchUpdateItemResult {
  productId: string = '';
  productName: string = '';
  previousQuantity: number = 0;
  newQuantity: number = 0;
  delta: number = 0;
}

export class BatchUpdateResult {
  success: boolean = false;
  updatedItems: BatchUpdateItemResult[] = [];
  message: string = '';
}

export class InventoryUpdateResult {
  success: boolean = false;
  product: Product = new Product();
  transaction: InventoryTransaction = new InventoryTransaction();
  message: string = '';
}

export class LowStockAlert {
  productId: string = '';
  sku: string = '';
  name: string = '';
  category: string = '';
  currentQuantity: number = 0;
  minStockThreshold: number = 0;
  deficit: number = 0;
  severity: 'CRITICAL' | 'WARNING' = 'WARNING';
  timestamp: string = '';
}

export class CategorySummary {
  category: string = '';
  count: number = 0;
  totalUnits: number = 0;
  totalValue: number = 0;
}

export class InventorySummary {
  totalProducts: number = 0;
  totalStockUnits: number = 0;
  totalInventoryValue: number = 0;
  lowStockCount: number = 0;
  outOfStockCount: number = 0;
  categories: CategorySummary[] = [];
  generatedAt: string = '';
}

export class RpcLog {
  id: string = '';
  timestamp: string = '';
  caller: string = '';
  target: string = '';
  method: string = '';
  status: 'SUCCESS' | 'FAILED' = 'SUCCESS';
  latencyMs: number = 0;
  details: string = '';
}
