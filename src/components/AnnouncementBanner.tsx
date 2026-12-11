'use client';

import { useEffect, useState } from 'react';
import { Info, AlertTriangle, Wrench, Sparkles, X } from 'lucide-react';

interface Announcement {
  id: string;
  title: string;
  message: string;
  type: string;
}

const TYPE_CONFIG: Record<string, { bg: string; icon: typeof Info }> = {
  info: { bg: 'bg-blue-500/10 border-blue-500/30 text-blue-700 dark:text-blue-300', icon: Info },
  warning: { bg: 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300', icon: AlertTriangle },
  maintenance: { bg: 'bg-orange-500/10 border-orange-500/30 text-orange-700 dark:text-orange-300', icon: Wrench },
  update: { bg: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300', icon: Sparkles },
};

export function AnnouncementBanner() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  useEffect(() => {
    const stored = sessionStorage.getItem('bizlyft-dismissed-announcements');
    if (stored) setDismissed(new Set(JSON.parse(stored)));

    fetch('/api/announcements')
      .then((r) => (r.ok ? r.json() : []))
      .then(setAnnouncements)
      .catch(() => {});
  }, []);

  function dismiss(id: string) {
    const next = new Set(dismissed);
    next.add(id);
    setDismissed(next);
    sessionStorage.setItem('bizlyft-dismissed-announcements', JSON.stringify([...next]));
  }

  const visible = announcements.filter((a) => !dismissed.has(a.id));
  if (visible.length === 0) return null;

  return (
    <div className="space-y-2 mb-4">
      {visible.map((a) => {
        const config = TYPE_CONFIG[a.type] || TYPE_CONFIG.info;
        const Icon = config.icon;
        return (
          <div key={a.id} className={`flex items-start gap-3 px-4 py-3 rounded-lg border ${config.bg}`}>
            <Icon className="w-4 h-4 mt-0.5 shrink-0" />
            <div className="flex-1 min-w-0">
              <span className="font-semibold text-sm">{a.title}</span>
              <span className="text-sm ml-2 opacity-80">{a.message}</span>
            </div>
            <button onClick={() => dismiss(a.id)} className="shrink-0 opacity-50 hover:opacity-100 transition-opacity">
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
