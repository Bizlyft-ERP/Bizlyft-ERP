'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { MessageSquare, Send } from 'lucide-react';

interface Reply {
  id: string;
  author: string;
  role: string;
  message: string;
  createdAt: string;
}

interface Ticket {
  id: string;
  ticketNo: string;
  companyCode: string;
  companyName: string;
  createdBy: string;
  email: string | null;
  subject: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
  replies: Reply[];
}

const statusColors: Record<string, string> = {
  OPEN: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  IN_PROGRESS: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  RESOLVED: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  CLOSED: 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400',
};

const priorityColors: Record<string, string> = {
  LOW: 'text-gray-500',
  MEDIUM: 'text-blue-600',
  HIGH: 'text-orange-600',
  URGENT: 'text-red-600 font-semibold',
};

const statuses = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

export default function AdminTicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selected, setSelected] = useState<Ticket | null>(null);
  const [replyText, setReplyText] = useState('');
  const [filter, setFilter] = useState('ALL');

  async function loadTickets() {
    const res = await fetch('/api/super-admin/tickets');
    if (res.ok) setTickets(await res.json());
  }

  useEffect(() => { loadTickets(); }, []);

  async function updateStatus(id: string, status: string) {
    const res = await fetch(`/api/super-admin/tickets/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      toast.success(`Status updated to ${status}`);
      await loadTickets();
      if (selected) {
        const updated = (await (await fetch('/api/super-admin/tickets')).json()) as Ticket[];
        setSelected(updated.find((t) => t.id === selected.id) || null);
      }
    }
  }

  async function handleReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !replyText.trim()) return;
    const res = await fetch(`/api/tickets/${selected.id}/replies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: replyText }),
    });
    if (res.ok) {
      toast.success('Reply sent');
      setReplyText('');
      await loadTickets();
      const updated = (await (await fetch('/api/super-admin/tickets')).json()) as Ticket[];
      setSelected(updated.find((t) => t.id === selected.id) || null);
    }
  }

  const filtered = filter === 'ALL' ? tickets : tickets.filter((t) => t.status === filter);
  const counts = {
    ALL: tickets.length,
    OPEN: tickets.filter((t) => t.status === 'OPEN').length,
    IN_PROGRESS: tickets.filter((t) => t.status === 'IN_PROGRESS').length,
    RESOLVED: tickets.filter((t) => t.status === 'RESOLVED').length,
    CLOSED: tickets.filter((t) => t.status === 'CLOSED').length,
  };

  if (selected) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => setSelected(null)}>Back</Button>
          <h1 className="text-lg font-semibold">Ticket #{selected.ticketNo}</h1>
          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusColors[selected.status]}`}>{selected.status.replace('_', ' ')}</span>
        </div>

        <Card>
          <CardContent className="pt-6 space-y-4">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="font-semibold">{selected.subject}</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  {selected.createdBy}@{selected.companyCode} ({selected.companyName}) · {selected.category} · <span className={priorityColors[selected.priority]}>{selected.priority}</span> · {new Date(selected.createdAt).toLocaleString()}
                </p>
                {selected.email && <p className="text-xs text-muted-foreground">Email: {selected.email}</p>}
              </div>
              <div className="flex gap-1">
                {statuses.map((s) => (
                  <Button key={s} variant={selected.status === s ? 'default' : 'outline'} size="sm" className="text-xs" onClick={() => updateStatus(selected.id, s)}>
                    {s.replace('_', ' ')}
                  </Button>
                ))}
              </div>
            </div>
            <p className="text-sm whitespace-pre-wrap">{selected.description}</p>
          </CardContent>
        </Card>

        <div className="space-y-3">
          {selected.replies.map((r) => (
            <div key={r.id} className={`flex ${r.role === 'ADMIN' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[75%] rounded-xl px-4 py-3 text-sm ${r.role === 'ADMIN' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                <p className="font-medium text-xs mb-1 opacity-70">{r.author} ({r.role}) · {new Date(r.createdAt).toLocaleString()}</p>
                <p className="whitespace-pre-wrap">{r.message}</p>
              </div>
            </div>
          ))}
        </div>

        {selected.status !== 'CLOSED' && (
          <form onSubmit={handleReply} className="flex gap-2">
            <Input value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Type your reply to the customer..." className="flex-1" />
            <Button type="submit" size="sm"><Send className="w-4 h-4 mr-1" /> Send</Button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Support Tickets</h1>
        <p className="text-sm text-muted-foreground">Manage customer support requests across all tenants.</p>
      </div>

      <div className="flex gap-2">
        {(['ALL', ...statuses] as const).map((s) => (
          <Button key={s} variant={filter === s ? 'default' : 'outline'} size="sm" onClick={() => setFilter(s)}>
            {s.replace('_', ' ')} ({counts[s as keyof typeof counts]})
          </Button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No tickets found.</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((t) => (
            <Card key={t.id} className="cursor-pointer hover:border-primary/30 transition-colors" onClick={() => setSelected(t)}>
              <CardContent className="py-4 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs text-muted-foreground">{t.ticketNo}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[t.status]}`}>{t.status.replace('_', ' ')}</span>
                    <span className={`text-xs font-medium ${priorityColors[t.priority]}`}>{t.priority}</span>
                    <span className="text-xs text-muted-foreground">· {t.companyCode}</span>
                  </div>
                  <p className="font-medium text-sm mt-1 truncate">{t.subject}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{t.createdBy}@{t.companyCode} · {t.category} · {new Date(t.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="flex items-center gap-1 text-muted-foreground">
                  <MessageSquare className="w-4 h-4" />
                  <span className="text-xs">{t.replies.length}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
