import Link from 'next/link';
import { Building2, Package, BookOpen, ArrowRight } from 'lucide-react';

const masters = [
  {
    title: 'Company Master',
    description:
      'Configure your business legal entity, GSTIN, state code, bank details, and invoice numbering.',
    href: '/masters/company',
    icon: Building2,
    accent: 'bg-[#007AFF]/10 text-[#007AFF]',
  },
  {
    title: 'Item Master & GST Slabs',
    description:
      'Manage hardware & tool SKUs, HSN codes, GST tax slabs (0–28%), multi-unit conversions, and pricing.',
    href: '/masters/items',
    icon: Package,
    accent: 'bg-[#34C759]/10 text-[#248A3D]',
  },
  {
    title: 'Ledger Master',
    description:
      'Unified directory for B2B/B2C Customers, Suppliers, and General Ledger accounts with credit limits.',
    href: '/masters/ledgers',
    icon: BookOpen,
    accent: 'bg-[#AF52DE]/10 text-[#8944AB]',
  },
];

export default function HomePage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-[28px] font-semibold tracking-tight text-[#1D1D1F]">
          Masters Overview
        </h1>
        <p className="text-[14px] text-[#86868B] mt-1">
          Set up your core company, inventory catalog, GST slabs, and accounting ledgers.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {masters.map((m) => {
          const Icon = m.icon;
          return (
            <Link
              key={m.href}
              href={m.href}
              className="group rounded-2xl bg-white border border-black/[0.08] p-6 shadow-xs hover:shadow-md hover:border-black/[0.15] transition-all flex flex-col justify-between"
            >
              <div>
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${m.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="text-[17px] font-semibold text-[#1D1D1F] tracking-tight">
                  {m.title}
                </h2>
                <p className="text-[13.5px] text-[#86868B] mt-2 leading-relaxed">
                  {m.description}
                </p>
              </div>
              <div className="mt-6 flex items-center gap-1.5 text-[13px] font-medium text-[#007AFF] group-hover:translate-x-0.5 transition-transform">
                <span>Open {m.title}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
