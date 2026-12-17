'use client';

import { useState, useEffect, useRef } from 'react';
import { MessageSquare, X, Send, Plus, ArrowLeft } from 'lucide-react';

interface Reply { id: string; author: string; role: string; message: string; createdAt: string; }
interface Ticket { id: string; ticketNo: string; subject: string; status: string; createdAt: string; replies: Reply[]; }

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'list' | 'new' | 'chat'>('list');
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selected, setSelected] = useState<Ticket | null>(null);
  const [reply, setReply] = useState('');
  const [form, setForm] = useState({ subject: '', description: '', email: '' });
  const [error, setError] = useState('');
  const [isUser, setIsUser] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  async function load() {
    const res = await fetch('/api/tickets');
    if (res.ok) { setTickets(await res.json()); setIsUser(true); }
    else setIsUser(false);
  }

  useEffect(() => { if (open) load(); }, [open]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [selected?.replies.length]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault(); setError('');
    const res = await fetch('/api/tickets', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, category: 'General', priority: 'MEDIUM' }) });
    const data = await res.json();
    if (!res.ok) { setError(data.error); return; }
    setForm({ subject: '', description: '', email: '' });
    await load();
    setView('list');
  }

  async function handleReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !reply.trim()) return;
    const res = await fetch(`/api/tickets/${selected.id}/replies`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: reply }) });
    if (res.ok) {
      setReply('');
      await load();
      const updated = tickets.find((t) => t.id === selected.id);
      if (updated) setSelected(updated);
      else { const all = await (await fetch('/api/tickets')).json(); setSelected(all.find((t: Ticket) => t.id === selected.id) || null); setTickets(all); }
    }
  }

  function openTicket(t: Ticket) { setSelected(t); setView('chat'); }

  const statusDot: Record<string, string> = { OPEN: 'bg-blue-500', IN_PROGRESS: 'bg-amber-500', RESOLVED: 'bg-green-500', CLOSED: 'bg-gray-400' };

  return (
    <>
      {/* FAB */}
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-[#1E3A5F] text-white shadow-lg hover:bg-[#162D4A] active:scale-95 flex items-center justify-center transition-all duration-200"
        style={{ transition: 'background-color 200ms, transform 200ms cubic-bezier(0.2,0.8,0.2,1)' }}
      >
        {open ? <X className="w-6 h-6" /> : <MessageSquare className="w-6 h-6" />}
      </button>

      {/* Chat panel */}
      {open && (
        <div
          className="fixed bottom-24 right-6 z-50 w-[380px] max-h-[520px] rounded-2xl border border-border bg-background shadow-2xl flex flex-col overflow-hidden"
          style={{ animation: 'chatIn 300ms cubic-bezier(0.2,0.8,0.2,1)' }}
        >
          <style>{`
            @keyframes chatIn { from { opacity:0; transform: translateY(16px) scale(0.96); } to { opacity:1; transform: translateY(0) scale(1); } }
            @media (prefers-reduced-motion: reduce) { * { animation-duration: 0.01ms !important; } }
          `}</style>

          {/* Header */}
          <div className="px-4 py-3 border-b bg-[#1E3A5F] text-white flex items-center gap-3">
            {view !== 'list' && (
              <button onClick={() => { setView('list'); setSelected(null); }} className="hover:opacity-70"><ArrowLeft className="w-4 h-4" /></button>
            )}
            <h3 className="text-sm font-semibold flex-1">
              {view === 'list' && 'Support'}
              {view === 'new' && 'New Ticket'}
              {view === 'chat' && `#${selected?.ticketNo}`}
            </h3>
            {view === 'list' && isUser && (
              <button onClick={() => setView('new')} className="hover:opacity-70"><Plus className="w-4 h-4" /></button>
            )}
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto">
            {!isUser ? (
              <div className="p-6 text-center text-sm text-muted-foreground">Please log in to access support.</div>
            ) : view === 'list' ? (
              <div>
                {tickets.length === 0 ? (
                  <div className="p-6 text-center text-sm text-muted-foreground">
                    No tickets yet.
                    <button onClick={() => setView('new')} className="block mx-auto mt-2 text-[#007AFF] font-medium text-sm">Create one</button>
                  </div>
                ) : (
                  tickets.map((t) => (
                    <button key={t.id} onClick={() => openTicket(t)} className="w-full text-left px-4 py-3 border-b border-border hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${statusDot[t.status]}`} />
                        <span className="text-xs text-muted-foreground font-mono">{t.ticketNo}</span>
                        <span className="text-xs text-muted-foreground ml-auto">{t.replies.length} replies</span>
                      </div>
                      <p className="text-sm font-medium mt-1 truncate">{t.subject}</p>
                    </button>
                  ))
                )}
              </div>
            ) : view === 'new' ? (
              <form onSubmit={handleCreate} className="p-4 space-y-3">
                {error && <p className="text-xs text-destructive">{error}</p>}
                <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Subject *" required className="w-full h-9 px-3 rounded-lg border border-input bg-transparent text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#007AFF]/30" />
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe your issue... *" required rows={4} className="w-full px-3 py-2 rounded-lg border border-input bg-transparent text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#007AFF]/30 resize-none" />
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Your email (for updates)" className="w-full h-9 px-3 rounded-lg border border-input bg-transparent text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#007AFF]/30" />
                <button type="submit" className="w-full h-9 rounded-lg bg-[#1E3A5F] text-white text-sm font-medium hover:bg-[#162D4A] active:scale-[0.98] transition-all">Submit Ticket</button>
              </form>
            ) : view === 'chat' && selected ? (
              <div className="flex flex-col h-full">
                <div className="px-4 py-3 border-b bg-muted/30">
                  <p className="text-sm font-medium">{selected.subject}</p>
                  <p className="text-xs text-muted-foreground">{selected.status.replace('_', ' ')} · {new Date(selected.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="flex-1 overflow-y-auto p-3 space-y-2 max-h-[280px]">
                  {selected.replies.map((r) => (
                    <div key={r.id} className={`flex ${r.role === 'CUSTOMER' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] rounded-xl px-3 py-2 text-sm ${r.role === 'CUSTOMER' ? 'bg-[#1E3A5F] text-white' : 'bg-muted'}`}>
                        <p className="text-[11px] opacity-60 mb-0.5">{r.author} · {new Date(r.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                        <p className="whitespace-pre-wrap">{r.message}</p>
                      </div>
                    </div>
                  ))}
                  <div ref={bottomRef} />
                </div>
              </div>
            ) : null}
          </div>

          {/* Reply bar */}
          {view === 'chat' && selected && selected.status !== 'CLOSED' && (
            <form onSubmit={handleReply} className="border-t px-3 py-2 flex gap-2">
              <input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Type a message..." className="flex-1 h-9 px-3 rounded-lg border border-input bg-transparent text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-[#007AFF]/30" />
              <button type="submit" className="h-9 w-9 rounded-lg bg-[#1E3A5F] text-white flex items-center justify-center hover:bg-[#162D4A] active:scale-95 transition-all"><Send className="w-4 h-4" /></button>
            </form>
          )}
        </div>
      )}
    </>
  );
}
