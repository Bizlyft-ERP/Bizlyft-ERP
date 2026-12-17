import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getActiveDb } from '@/lib/tenant-prisma';
import crypto from 'crypto';
import { requirePermission } from '@/lib/require-permission';

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const auth = await requirePermission('reports', 'VIEW');
  if (!auth.allowed) return auth.response!;

  try {
    const { docType, docId, docNumber, templateId } = await request.json();

    if (!docType || !docId || !docNumber) {
      return NextResponse.json({ error: 'docType, docId, and docNumber are required' }, { status: 400 });
    }

    const { db } = await getActiveDb();
    const code = crypto.randomBytes(16).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await db.printCode.create({
      data: {
        code,
        docType,
        docId,
        docNumber,
        companyCode: session.companyCode!,
        templateId: templateId || null,
        expiresAt,
      },
    });

    return NextResponse.json({ code, expiresAt: expiresAt.toISOString() });
  } catch (error) {
    console.error('Print code generation error:', error);
    return NextResponse.json({ error: 'Failed to generate print code' }, { status: 500 });
  }
}
