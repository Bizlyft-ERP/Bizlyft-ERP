'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ShieldCheck,
  BarChart3,
  Activity,
  Megaphone,
  Users,
  LogOut,
  MessageSquare,
  FileText,
} from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarRail,
} from '@/components/ui/sidebar';

const adminNav = [
  { href: '/super-admin', label: 'Portal', icon: ShieldCheck },
  { href: '/super-admin/dashboard', label: 'Tenant Stats', icon: BarChart3 },
  { href: '/super-admin/activity', label: 'Activity Log', icon: Activity },
  { href: '/super-admin/announcements', label: 'Announcements', icon: Megaphone },
  { href: '/super-admin/tickets', label: 'Support Tickets', icon: MessageSquare },
  { href: '/super-admin/usage', label: 'Usage Analytics', icon: Users },
  { href: '/super-admin/print-templates', label: 'Print Templates', icon: FileText },
];

function isActive(pathname: string, href: string) {
  if (href === '/super-admin') return pathname === '/super-admin';
  return pathname.startsWith(href);
}

export function SuperAdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <Sidebar collapsible="icon" className="border-r-0">
      <SidebarHeader className="border-b border-sidebar-border px-3 py-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href="/super-admin" />}>
              <div className="flex size-8 items-center justify-center rounded-lg bg-white/10 text-white font-semibold text-sm shadow-sm">
                <ShieldCheck className="size-4" />
              </div>
              <div className="grid flex-1 text-left leading-tight">
                <span className="truncate text-sm font-semibold tracking-tight">Bizlyft</span>
                <span className="truncate text-xs opacity-60">Super Admin</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] uppercase tracking-widest opacity-50">
            Administration
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {adminNav.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    render={<Link href={item.href} />}
                    isActive={isActive(pathname, item.href)}
                    tooltip={item.label}
                  >
                    <item.icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border px-3 py-3 space-y-1">
        <ThemeToggle />
        <button
          onClick={async () => {
            await fetch('/api/auth/logout', { method: 'POST' });
            router.push('/welcome');
            router.refresh();
          }}
          className="flex items-center gap-2 w-full px-2 py-1.5 rounded-md text-xs opacity-60 hover:opacity-100 hover:bg-sidebar-accent transition-opacity group-data-[collapsible=icon]:justify-center"
        >
          <LogOut className="w-4 h-4" />
          <span className="group-data-[collapsible=icon]:hidden">Logout</span>
        </button>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
