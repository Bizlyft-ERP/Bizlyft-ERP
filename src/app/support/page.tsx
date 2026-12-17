'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Plus, MessageSquare, Clock, CheckCircle2, AlertCircle, Send } from 'lucide-react';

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
  URGENT: 'text-red-600',
};

export default function SupportPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState<Ticket | null>(null);
  const [replyText, setReplyText] = useState('');
  const [form, setForm] = useState({ subject: '', description: '', category: 'General', priority: 'MEDIUM', email: '' });

  async function loadTickets() {
    const res = await fetch('/api/tickets');
    if (res.ok) setTickets(await res.json());
  }

  useEffect(() => { loadTickets(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) { toast.error(data.error); return; }
    toast.success(`Ticket #${data.ticketNo} created`);
    setShowForm(false);
    setForm({ subject: '', description: '', category: 'General', priority: 'MEDIUM', email: '' });
    await loadTickets();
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
      const updated = (await (await fetch('/api/tickets')).json()) as Ticket[];
      setSelected(updated.find((t) => t.id === selected.id) || null);
    }
  }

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
            <div>
              <h2 className="font-semibold">{selected.subject}</h2>
              <p className="text-sm text-muted-foreground mt-1">{selected.category} · {selected.priority} priority · {new Date(selected.createdAt).toLocaleDateString()}</p>
            </div>
            <p className="text-sm whitespace-pre-wrap">{selected.description}</p>
          </CardContent>
        </Card>

        <div className="space-y-3">
          {selected.replies.map((r) => (
            <div key={r.id} className={`flex ${r.role === 'CUSTOMER' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[75%] rounded-xl px-4 py-3 text-sm ${r.role === 'CUSTOMER' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                <p className="font-medium text-xs mb-1 opacity-70">{r.author} · {new Date(r.createdAt).toLocaleString()}</p>
                <p className="whitespace-pre-wrap">{r.message}</p>
              </div>
            </div>
          ))}
        </div>

        {selected.status !== 'CLOSED' && (
          <form onSubmit={handleReply} className="flex gap-2">
            <Input value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Type your reply..." className="flex-1" />
            <Button type="submit" size="sm"><Send className="w-4 h-4 mr-1" /> Send</Button>
          </form>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Support</h1>
          <p className="text-sm text-muted-foreground">Create and track support tickets.</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}><Plus className="w-4 h-4 mr-1" /> New Ticket</Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle>New Support Ticket</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Subject *</Label>
                  <Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Brief description of the issue" required />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Your Email (for notifications)</Label>
                  <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@company.com" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Description *</Label>
                <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe the issue in detail..." rows={4} required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Category</Label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs">
                    <option>General</option>
                    <option>Billing</option>
                    <option>Bug Report</option>
                    <option>Feature Request</option>
                    <option>Data Issue</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Priority</Label>
                  <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs">
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end"><Button type="submit">Submit Ticket</Button></div>
            </form>
          </CardContent>
        </Card>
      )}

      {tickets.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No tickets yet. Click &quot;New Ticket&quot; to create one.</CardContent></Card>
      ) : (
        <div className="space-y-2">
          {tickets.map((t) => (
            <Card key={t.id} className="cursor-pointer hover:border-primary/30 transition-colors" onClick={() => setSelected(t)}>
              <CardContent className="py-4 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">{t.ticketNo}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[t.status]}`}>{t.status.replace('_', ' ')}</span>
                    <span className={`text-xs font-medium ${priorityColors[t.priority]}`}>{t.priority}</span>
                  </div>
                  <p className="font-medium text-sm mt-1 truncate">{t.subject}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{t.category} · {new Date(t.createdAt).toLocaleDateString()}</p>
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
