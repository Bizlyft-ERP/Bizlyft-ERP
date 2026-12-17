import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { sendEmail, ticketReplyEmail } from '@/lib/email';
import { requirePermission } from '@/lib/require-permission';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const auth = await requirePermission('support', 'CREATE');
  if (!auth.allowed) return auth.response!;

  const { id } = await params;
  const { message } = await request.json();
  if (!message?.trim()) {
    return NextResponse.json({ error: 'Message is required.' }, { status: 400 });
  }

  const ticket = await prisma.supportTicket.findUnique({ where: { id } });
  if (!ticket) return NextResponse.json({ error: 'Ticket not found' }, { status: 404 });

  if (session.role === 'TENANT_USER' && ticket.companyCode !== session.companyCode) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }

  const role = session.role === 'SUPER_ADMIN' ? 'ADMIN' : 'CUSTOMER';
  const author = session.role === 'SUPER_ADMIN' ? 'Admin' : session.username;

  const reply = await prisma.ticketReply.create({
    data: { ticketId: id, author, role, message: message.trim() },
  });

  if (session.role === 'SUPER_ADMIN' && ticket.email) {
    sendEmail(ticket.email, `Reply on Ticket #${ticket.ticketNo}`, ticketReplyEmail(ticket, author, message.trim()));
  }
  if (session.role === 'TENANT_USER') {
    const adminEmail = process.env.ADMIN_EMAIL;
    if (adminEmail) {
      sendEmail(adminEmail, `Customer reply on Ticket #${ticket.ticketNo}`, ticketReplyEmail(ticket, author, message.trim()));
    }
  }

  return NextResponse.json(reply, { status: 201 });
}
