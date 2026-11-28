import { NextResponse } from 'next/server';
import { MonitoringClient } from '@/lib/services';

export async function GET() {
  try {
    const logs = MonitoringClient.getAllRpcLogs(60);
    const gateways = await MonitoringClient.checkGateways();
    return NextResponse.json({ success: true, logs, gateways });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
