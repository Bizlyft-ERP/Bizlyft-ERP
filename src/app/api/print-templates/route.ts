import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { requirePermission } from '@/lib/require-permission';

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const auth = await requirePermission('settings', 'VIEW');
  if (!auth.allowed) return auth.response!;

  const { searchParams } = new URL(request.url);
  const formType = searchParams.get('formType');

  const where: Record<string, unknown> = {};
  if (formType) where.formType = formType;
  // Non-admin users only see active templates
  if (session.role !== 'SUPER_ADMIN') where.active = true;

  const templates = await prisma.printTemplate.findMany({
    where,
    orderBy: [{ formType: 'asc' }, { isDefault: 'desc' }, { name: 'asc' }],
  });
  return NextResponse.json(templates);
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { name, formType, paperSize, fileName, isDefault, copyLabels } = await request.json();
  if (!name?.trim() || !formType || !paperSize || !fileName?.trim()) {
    return NextResponse.json({ error: 'Name, form type, paper size, and file name are required' }, { status: 400 });
  }

  // If setting as default, unset other defaults for this form type
  if (isDefault) {
    await prisma.printTemplate.updateMany({ where: { formType, isDefault: true }, data: { isDefault: false } });
  }

  const template = await prisma.printTemplate.create({
    data: { name: name.trim(), formType, paperSize, fileName: fileName.trim(), isDefault: !!isDefault, copyLabels: copyLabels?.trim() || 'Original' },
  });
  return NextResponse.json(template, { status: 201 });
}
