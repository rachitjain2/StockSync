import { NextResponse } from 'next/server';
import { MonitoringClient } from '@/lib/services';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const action = body.action === 'deductAndRestore' ? 'deductAndRestore' : 'checkStock';
    const result = await MonitoringClient.triggerDemonstrationRpc(action);
    return NextResponse.json({ success: true, ...result });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
