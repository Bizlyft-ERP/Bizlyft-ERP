import type { Metadata } from 'next';
import './globals.css';
import { AppSidebar } from '@/components/AppSidebar';
import { SidebarProvider, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Separator } from '@/components/ui/separator';
import { Plus_Jakarta_Sans } from "next/font/google";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner";
import { AnnouncementBanner } from "@/components/AnnouncementBanner";
import { ChatWidget } from "@/components/ChatWidget";
import { RouteGuard } from "@/components/RouteGuard";

const jakarta = Plus_Jakarta_Sans({subsets:['latin'],variable:'--font-sans',weight:['400','500','600','700']});

export const metadata: Metadata = {
  title: 'Bizlyft — Lifting Your Business',
  description: 'GST-ready ERP for SMBs — Lifting Your Business',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={cn("font-sans", jakarta.variable)}>
      <body className="antialiased bg-background text-foreground font-sans">
        <TooltipProvider>
          <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
              <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
                <SidebarTrigger className="-ml-1" />
                <Separator orientation="vertical" className="mr-2 h-4" />
                <span className="text-sm text-muted-foreground">Bizlyft</span>
              </header>
              <main className="flex-1 p-6 max-w-7xl mx-auto w-full">
                <AnnouncementBanner />
                <RouteGuard>{children}</RouteGuard>
              </main>
            </SidebarInset>
          </SidebarProvider>
        </TooltipProvider>
        <ChatWidget />
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
