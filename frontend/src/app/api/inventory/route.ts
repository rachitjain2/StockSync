import { NextResponse } from 'next/server';
import { InventoryClient } from '@/lib/services';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || undefined;
    const category = searchParams.get('category') || undefined;
    const lowStockOnly = searchParams.get('lowStockOnly') === 'true';

    const products = InventoryClient.getProducts({ search, category, lowStockOnly });
    const summary = InventoryClient.getSummary();
    const alerts = InventoryClient.getLowStockAlerts();

    return NextResponse.json({
      success: true,
      products,
      summary,
      alerts,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const product = InventoryClient.registerProduct(body);
    return NextResponse.json({ success: true, product });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { productId, delta, reason } = body;
    const result = InventoryClient.updateInventory(productId, Number(delta), reason);
    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 400 });
  }
}
