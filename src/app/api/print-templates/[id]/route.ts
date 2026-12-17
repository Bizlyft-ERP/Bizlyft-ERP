import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json();
  const data: Record<string, unknown> = {};
  if (body.name !== undefined) data.name = body.name.trim();
  if (body.paperSize !== undefined) data.paperSize = body.paperSize;
  if (body.fileName !== undefined) data.fileName = body.fileName.trim();
  if (body.active !== undefined) data.active = body.active;
  if (body.copyLabels !== undefined) data.copyLabels = body.copyLabels.trim() || 'Original';

  if (body.isDefault === true) {
    const existing = await prisma.printTemplate.findUnique({ where: { id } });
    if (existing) {
      await prisma.printTemplate.updateMany({ where: { formType: existing.formType, isDefault: true }, data: { isDefault: false } });
    }
    data.isDefault = true;
  } else if (body.isDefault === false) {
    data.isDefault = false;
  }

  const updated = await prisma.printTemplate.update({ where: { id }, data });
  return NextResponse.json(updated);
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session || session.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  await prisma.printTemplate.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
