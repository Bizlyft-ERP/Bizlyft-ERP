import { PrismaClient } from '@prisma/client';
import { prisma as controlPrisma } from './prisma';
import { getSession } from './auth';
import { trackApiCall } from './usage-tracker';

const tenantClients = new Map<string, PrismaClient>();

export function getPrismaForDatabase(databaseUrl: string): PrismaClient {
  let client = tenantClients.get(databaseUrl);
  if (!client) {
    client = new PrismaClient({
      datasources: { db: { url: databaseUrl } },
    });
    tenantClients.set(databaseUrl, client);
  }
  return client;
}

function buildTenantConnectionString(companyCode: string): string {
  const instance = process.env.SQL_SERVER_INSTANCE || 'SQLEXPRESS';
  const password = process.env.SQL_PASSWORD || '';
  const base = `sqlserver://localhost;database=Bizlyft-${companyCode};trustServerCertificate=true;instanceName=${instance}`;
  return password
    ? `${base};user=sa;password=${password}`
    : `${base};integratedSecurity=true`;
}

/**
 * Resolves the active PrismaClient for the current request.
 * - If a tenant user is logged in, verifies their subscription is ACTIVE and returns their isolated DB client.
 * - If no session is present (e.g. direct local testing), falls back to the default local DB.
 */
export async function getActiveDb(): Promise<{
  db: PrismaClient;
  error?: string;
  status?: number;
}> {
  const session = await getSession();
  if (!session || session.role !== 'TENANT_USER' || !session.companyCode) {
    return { db: controlPrisma };
  }

  const tenant = await controlPrisma.tenant.findUnique({
    where: { companyCode: session.companyCode },
  });

  if (!tenant) {
    return { db: controlPrisma, error: 'Tenant not found', status: 404 };
  }

  if (tenant.status !== 'ACTIVE') {
    return {
      db: controlPrisma,
      error: 'Subscription suspended. Please contact your software provider.',
      status: 403,
    };
  }

  const connectionString = buildTenantConnectionString(session.companyCode);
  trackApiCall(session.companyCode).catch(() => {});
  return { db: getPrismaForDatabase(connectionString) };
}
