import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

async function requireSuperAdmin() {
  const session = await getSession();
  return session?.role === 'SUPER_ADMIN';
}

export async function GET() {
  if (!(await requireSuperAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const announcements = await prisma.announcement.findMany({
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json(announcements);
}

export async function POST(request: Request) {
  if (!(await requireSuperAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = await request.json();
    const { title, message, type, targetAll, targetCodes, expiresAt } = body;

    if (!title || !message) {
      return NextResponse.json({ error: 'Title and message are required' }, { status: 400 });
    }

    const announcement = await prisma.announcement.create({
      data: {
        title,
        message,
        type: type || 'info',
        targetAll: targetAll !== false,
        targetCodes: targetAll === false ? targetCodes || null : null,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
      },
    });

    return NextResponse.json(announcement, { status: 201 });
  } catch (err) {
    console.error('POST /api/super-admin/announcements error:', err);
    return NextResponse.json({ error: 'Failed to create announcement' }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!(await requireSuperAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const { id, active } = await request.json();
    if (!id || typeof active !== 'boolean') {
      return NextResponse.json({ error: 'Valid id and active status required' }, { status: 400 });
    }
    const updated = await prisma.announcement.update({
      where: { id },
      data: { active },
    });
    return NextResponse.json(updated);
  } catch {
    return NextResponse.json({ error: 'Failed to update announcement' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  if (!(await requireSuperAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const { id } = await request.json();
    if (!id) {
      return NextResponse.json({ error: 'Announcement id required' }, { status: 400 });
    }
    await prisma.announcement.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Failed to delete announcement' }, { status: 500 });
  }
}
