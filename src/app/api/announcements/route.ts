import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json([]);
    }

    const now = new Date();

    if (session.role === 'SUPER_ADMIN') {
      const announcements = await prisma.announcement.findMany({
        where: {
          active: true,
          startsAt: { lte: now },
          OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
        },
        orderBy: { createdAt: 'desc' },
        select: { id: true, title: true, message: true, type: true, startsAt: true },
      });
      return NextResponse.json(announcements);
    }

    const companyCode = session.companyCode || '';
    const announcements = await prisma.announcement.findMany({
      where: {
        active: true,
        startsAt: { lte: now },
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      orderBy: { createdAt: 'desc' },
      select: { id: true, title: true, message: true, type: true, startsAt: true, targetAll: true, targetCodes: true },
    });

    const filtered = announcements.filter((a) => {
      if (a.targetAll) return true;
      if (a.targetCodes && companyCode) {
        return a.targetCodes.split(',').map((c: string) => c.trim().toUpperCase()).includes(companyCode.toUpperCase());
      }
      return false;
    });

    return NextResponse.json(
      filtered.map(({ targetAll: _a, targetCodes: _b, ...rest }) => rest),
    );
  } catch (err) {
    console.error('GET /api/announcements error:', err);
    return NextResponse.json([]);
  }
}
