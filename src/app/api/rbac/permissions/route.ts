import { NextResponse } from 'next/server';
import { MODULES, PERMISSIONS } from '@/lib/rbac';

export async function GET() {
  return NextResponse.json({ modules: MODULES, permissions: PERMISSIONS });
}
