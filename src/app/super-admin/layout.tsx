'use client';

import { usePathname } from 'next/navigation';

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

  return <>{children}</>;
}
