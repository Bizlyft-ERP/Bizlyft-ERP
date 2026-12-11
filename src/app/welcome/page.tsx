'use client';

import Link from 'next/link';
import { Building2, ShieldCheck, Wrench, ArrowRight, BarChart3, Package, FileText, Users } from 'lucide-react';

export default function SplashPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Hero Section */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 pb-8">
        {/* Logo & Branding */}
        <div className="text-center space-y-4 mb-12">
          <div className="w-20 h-20 rounded-3xl bg-[#1E3A5F] text-white flex items-center justify-center mx-auto shadow-lg">
            <Wrench className="w-10 h-10" />
          </div>
          <div>
            <h1 className="text-4xl font-bold tracking-tight text-[#1E3A5F]">Bizlyft</h1>
            <p className="text-lg text-[#1E3A5F]/60 mt-1">Business Management Business Management</p>
          </div>
        </div>

        {/* Feature Pills */}
        <div className="flex flex-wrap justify-center gap-3 mb-12 max-w-lg">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1E3A5F]/5 text-[#1E3A5F]/70 text-xs font-medium">
            <FileText className="w-3.5 h-3.5" /> GST Invoicing
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1E3A5F]/5 text-[#1E3A5F]/70 text-xs font-medium">
            <Package className="w-3.5 h-3.5" /> Inventory
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1E3A5F]/5 text-[#1E3A5F]/70 text-xs font-medium">
            <BarChart3 className="w-3.5 h-3.5" /> GSTR Reports
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1E3A5F]/5 text-[#1E3A5F]/70 text-xs font-medium">
            <Users className="w-3.5 h-3.5" /> Multi-Tenant
          </span>
        </div>

        {/* Two Login Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl">
          {/* Customer Login Card */}
          <Link
            href="/login"
            className="group relative flex flex-col items-center gap-4 p-8 rounded-2xl border border-[#E2E8F0] bg-white shadow-sm hover:shadow-lg hover:border-[#2563EB]/30 transition-all duration-200"
          >
            <div className="w-14 h-14 rounded-2xl bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center group-hover:bg-[#2563EB] group-hover:text-white transition-colors duration-200">
              <Building2 className="w-7 h-7" />
            </div>
            <div className="text-center">
              <h2 className="text-lg font-semibold text-[#1E3A5F]">Customer Login</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Sign in to your company account to manage billing, inventory & reports
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-sm font-medium text-[#2563EB] group-hover:gap-2 transition-all duration-200">
              Sign In <ArrowRight className="w-4 h-4" />
            </span>
          </Link>

          {/* Super Admin Card */}
          <Link
            href="/super-admin/login"
            className="group relative flex flex-col items-center gap-4 p-8 rounded-2xl border border-[#E2E8F0] bg-white shadow-sm hover:shadow-lg hover:border-[#1E3A5F]/30 transition-all duration-200"
          >
            <div className="w-14 h-14 rounded-2xl bg-[#1E3A5F]/10 text-[#1E3A5F] flex items-center justify-center group-hover:bg-[#1E3A5F] group-hover:text-white transition-colors duration-200">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div className="text-center">
              <h2 className="text-lg font-semibold text-[#1E3A5F]">Super Admin</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Provision customer databases, manage subscriptions & system settings
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-sm font-medium text-[#1E3A5F] group-hover:gap-2 transition-all duration-200">
              Admin Access <ArrowRight className="w-4 h-4" />
            </span>
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="py-6 text-center border-t border-[#E2E8F0]">
        <p className="text-xs text-muted-foreground">
          Bizlyft · GST-ready · B2B & B2C · Multi-tenant SaaS for Business Management SMBs
        </p>
      </footer>
    </div>
  );
}
