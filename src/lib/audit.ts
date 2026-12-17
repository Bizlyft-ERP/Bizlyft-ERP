import { getActiveDb } from '@/lib/tenant-prisma';
import { getSession } from '@/lib/auth';
import { headers } from 'next/headers';

interface AuditEntry {
  action: 'CREATE' | 'UPDATE' | 'DELETE';
  module: string;
  recordId?: string;
  recordRef?: string;
  details?: string;
}

export async function logAudit(entry: AuditEntry) {
  try {
    const session = await getSession();
    if (!session) return;

    const { db, error } = await getActiveDb();
    if (error || !db) return;

    const hdrs = await headers();
    const forwarded = hdrs.get('x-forwarded-for');
    const ip = forwarded?.split(',')[0]?.trim() || hdrs.get('x-real-ip') || null;

    await db.auditLog.create({
      data: {
        username: session.username,
        action: entry.action,
        module: entry.module,
        recordId: entry.recordId || null,
        recordRef: entry.recordRef || null,
        details: entry.details || null,
        ipAddress: ip,
      },
    });
  } catch {
    // audit logging should never break the main operation
  }
}
