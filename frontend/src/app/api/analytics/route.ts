import { NextResponse } from 'next/server';
import { AnalyticsClient } from '@/lib/services';

export async function GET() {
  try {
    const analytics = AnalyticsClient.getDashboardAnalytics();
    return NextResponse.json({ success: true, analytics });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
