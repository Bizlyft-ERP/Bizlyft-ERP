import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { requirePermission } from '@/lib/require-permission';

const CRYSTAL_API = process.env.CRYSTAL_REPORTS_API_URL || 'http://localhost:5000';

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const auth = await requirePermission('reports', 'VIEW');
  if (!auth.allowed) return auth.response!;

  try {
    const body = await request.json();
    const { templateName, parameters } = body;

    if (!templateName) {
      return NextResponse.json({ error: 'templateName is required' }, { status: 400 });
    }

    const tenantCode = session.companyCode || '_default';

    const res = await fetch(`${CRYSTAL_API}/api/render`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        TemplateName: templateName,
        TenantCode: tenantCode,
        Parameters: parameters || {},
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => 'Report render failed');
      return NextResponse.json({ error: errText }, { status: res.status });
    }

    const pdf = await res.arrayBuffer();
    return new Response(pdf, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${templateName}.pdf"`,
      },
    });
  } catch (error) {
    console.error('Report print error:', error);
    return NextResponse.json({ error: 'Failed to generate report' }, { status: 500 });
  }
}
