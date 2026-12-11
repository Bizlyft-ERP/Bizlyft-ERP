import { prisma } from '@/lib/prisma';

export type ActivityAction =
  | 'LOGIN'
  | 'LOGOUT'
  | 'CREATE_DOCUMENT'
  | 'DELETE_DOCUMENT'
  | 'UPDATE_DOCUMENT'
  | 'CREATE_TENANT'
  | 'TOGGLE_TENANT'
  | 'CREATE_ITEM'
  | 'CREATE_LEDGER'
  | 'DELETE_ITEM'
  | 'DELETE_LEDGER';

export async function logActivity(params: {
  tenantId?: string;
  companyCode?: string;
  username?: string;
  action: ActivityAction;
  resource?: string;
  resourceId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
}) {
  try {
    await prisma.activityLog.create({
      data: {
        tenantId: params.tenantId,
        companyCode: params.companyCode,
        username: params.username,
        action: params.action,
        resource: params.resource,
        resourceId: params.resourceId,
        details: params.details ? JSON.stringify(params.details) : undefined,
        ipAddress: params.ipAddress,
      },
    });
  } catch (err) {
    console.error('Failed to log activity:', err);
  }
}
