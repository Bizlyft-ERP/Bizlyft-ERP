import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { sendEmail, ticketCreatedEmail } from '@/lib/email';
import { requirePermission } from '@/lib/require-permission';

function generateTicketNo() {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const r = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `TK${y}${m}-${r}`;
}

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== 'TENANT_USER') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const auth = await requirePermission('support', 'VIEW');
  if (!auth.allowed) return auth.response!;
  const tickets = await prisma.supportTicket.findMany({
    where: { companyCode: session.companyCode! },
    orderBy: { createdAt: 'desc' },
    include: { replies: { orderBy: { createdAt: 'asc' } } },
  });
  return NextResponse.json(tickets);
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== 'TENANT_USER') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const auth2 = await requirePermission('support', 'CREATE');
  if (!auth2.allowed) return auth2.response!;

  const body = await request.json();
  const subject = (body.subject || '').trim();
  const description = (body.description || '').trim();
  const category = body.category || 'General';
  const priority = body.priority || 'MEDIUM';
  const email = (body.email || '').trim();

  if (!subject || !description) {
    return NextResponse.json({ error: 'Subject and description are required.' }, { status: 400 });
  }

  const tenant = await prisma.tenant.findUnique({ where: { companyCode: session.companyCode! } });

  const ticket = await prisma.supportTicket.create({
    data: {
      ticketNo: generateTicketNo(),
      companyCode: session.companyCode!,
      companyName: tenant?.companyName || session.companyCode!,
      createdBy: session.username,
      email,
      subject,
      description,
      category,
      priority,
    },
  });

  const adminEmail = process.env.ADMIN_EMAIL;
  if (adminEmail) {
    sendEmail(adminEmail, `New Ticket #${ticket.ticketNo}: ${subject}`, ticketCreatedEmail(ticket));
  }

  return NextResponse.json(ticket, { status: 201 });
}
