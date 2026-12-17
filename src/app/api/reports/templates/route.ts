import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';

const CRYSTAL_API = process.env.CRYSTAL_REPORTS_API_URL || 'http://localhost:5000';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const res = await fetch(`${CRYSTAL_API}/api/templates`);
    if (!res.ok) {
      return NextResponse.json({ error: 'Failed to fetch templates' }, { status: res.status });
    }
    const data = await res.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: 'Crystal Reports API not available' }, { status: 503 });
  }
}
