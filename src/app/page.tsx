import Link from 'next/link';
import { Building2, Package, BookOpen, ArrowRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

const masters = [
  {
    title: 'Company Master',
    description:
      'Configure your business legal entity, GSTIN, state code, bank details, and invoice numbering.',
    href: '/masters/company',
    icon: Building2,
    accent: 'bg-primary/10 text-primary',
  },
  {
    title: 'Item Master & GST Slabs',
    description:
      'Manage hardware & tool SKUs, HSN codes, GST tax slabs (0–28%), multi-unit conversions, and pricing.',
    href: '/masters/items',
    icon: Package,
    accent: 'bg-emerald-500/10 text-emerald-600',
  },
  {
    title: 'Ledger Master',
    description:
      'Unified directory for B2B/B2C Customers, Suppliers, and General Ledger accounts with credit limits.',
    href: '/masters/ledgers',
    icon: BookOpen,
    accent: 'bg-purple-500/10 text-purple-600',
  },
];

export default function HomePage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Masters Overview</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Set up your core company, inventory catalog, GST slabs, and accounting ledgers.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {masters.map((m) => {
          const Icon = m.icon;
          return (
            <Link key={m.href} href={m.href} className="group">
              <Card className="h-full hover:shadow-md hover:border-border/80 transition-all">
                <CardContent className="flex flex-col justify-between h-full p-6">
                  <div>
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${m.accent}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <h2 className="text-base font-semibold tracking-tight">{m.title}</h2>
                    <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                      {m.description}
                    </p>
                  </div>
                  <div className="mt-6 flex items-center gap-1.5 text-sm font-medium text-primary group-hover:translate-x-0.5 transition-transform">
                    <span>Open {m.title}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
