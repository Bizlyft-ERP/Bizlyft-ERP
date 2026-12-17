import { NextResponse } from 'next/server';
import { getPrismaForDatabase } from '@/lib/tenant-prisma';

const CRYSTAL_API = process.env.CRYSTAL_REPORTS_API_URL || 'http://localhost:5000';

function buildTenantConnectionString(companyCode: string): string {
  const instance = process.env.SQL_SERVER_INSTANCE || 'SQLEXPRESS';
  const password = process.env.SQL_PASSWORD || '';
  const base = `sqlserver://localhost;database=Bizlyft-${companyCode};trustServerCertificate=true;instanceName=${instance}`;
  return password
    ? `${base};user=sa;password=${password}`
    : `${base};integratedSecurity=true`;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ company: string; code: string }> }
) {
  try {
    const { company, code } = await params;
    const connStr = buildTenantConnectionString(company.toUpperCase());
    const db = getPrismaForDatabase(connStr);

    const printCode = await db.printCode.findUnique({ where: { code } });

    if (!printCode) {
      return new Response('<h1>Document not found</h1>', {
        status: 404,
        headers: { 'Content-Type': 'text/html' },
      });
    }

    if (printCode.expiresAt < new Date()) {
      return new Response('<h1>This document link has expired</h1>', {
        status: 410,
        headers: { 'Content-Type': 'text/html' },
      });
    }

    // Find default template for the doc type if no template specified
    let templateName = 'default.rpt';
    if (printCode.templateId) {
      const template = await db.printTemplate.findUnique({
        where: { id: printCode.templateId },
      });
      if (template) templateName = template.fileName;
    } else {
      const defaultTemplate = await db.printTemplate.findFirst({
        where: { formType: printCode.docType, isDefault: true, active: true },
      });
      if (defaultTemplate) templateName = defaultTemplate.fileName;
    }

    const res = await fetch(`${CRYSTAL_API}/api/render`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        TemplateName: templateName,
        TenantCode: company.toUpperCase(),
        Parameters: { DocId: printCode.docId, DocNumber: printCode.docNumber },
      }),
    });

    if (!res.ok) {
      return new Response('<h1>Failed to generate document</h1>', {
        status: 500,
        headers: { 'Content-Type': 'text/html' },
      });
    }

    const pdf = await res.arrayBuffer();
    return new Response(pdf, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${printCode.docNumber}.pdf"`,
        'Cache-Control': 'private, max-age=300',
      },
    });
  } catch (error) {
    console.error('Public print error:', error);
    return new Response('<h1>Something went wrong</h1>', {
      status: 500,
      headers: { 'Content-Type': 'text/html' },
    });
  }
}
