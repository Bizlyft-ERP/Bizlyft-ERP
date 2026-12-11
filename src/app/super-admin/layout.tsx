'use client';

import { usePathname } from 'next/navigation';
import { SuperAdminSidebar } from '@/components/SuperAdminSidebar';
import { SidebarProvider, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';

const STANDALONE_PATHS = ['/super-admin/login', '/super-admin'];

export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isStandalone = STANDALONE_PATHS.includes(pathname);

  if (isStandalone) {
    return (
      <div className="fixed inset-0 z-50 bg-[#F8FAFC] dark:bg-[#0B1120] overflow-auto">
        {children}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-background">
      <SidebarProvider>
        <SuperAdminSidebar />
        <SidebarInset>
          <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <span className="text-sm text-muted-foreground">Super Admin</span>
          </header>
          <main className="flex-1 p-6 max-w-7xl mx-auto w-full">
            {children}
          </main>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}
