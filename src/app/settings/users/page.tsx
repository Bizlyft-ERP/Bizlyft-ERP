'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Plus, Trash2, Edit2, User, UserCheck, UserX } from 'lucide-react';

interface TenantUser {
  id: string;
  username: string;
  fullName: string;
  email: string | null;
  active: boolean;
  lastLogin: string | null;
  createdAt: string;
  role: { id: string; name: string };
}

interface Role { id: string; name: string; }

export default function UsersPage() {
  const [users, setUsers] = useState<TenantUser[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<TenantUser | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [roleId, setRoleId] = useState('');

  async function loadUsers() {
    const res = await fetch('/api/rbac/users');
    if (res.ok) setUsers(await res.json());
  }
  async function loadRoles() {
    const res = await fetch('/api/rbac/roles');
    if (res.ok) {
      const data = await res.json();
      setRoles(data.map((r: Role & { _count?: unknown }) => ({ id: r.id, name: r.name })));
    }
  }
  useEffect(() => { loadUsers(); loadRoles(); }, []);

  function startNew() {
    setEditing(null); setUsername(''); setPassword(''); setFullName(''); setEmail(''); setRoleId('');
    setShowForm(true);
  }

  function startEdit(u: TenantUser) {
    setEditing(u); setUsername(u.username); setPassword(''); setFullName(u.fullName); setEmail(u.email || ''); setRoleId(u.role.id);
    setShowForm(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (editing) {
      const body: Record<string, unknown> = { fullName, email, roleId };
      if (password) body.password = password;
      const res = await fetch(`/api/rbac/users/${editing.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (res.ok) { toast.success('User updated'); setShowForm(false); await loadUsers(); } else { toast.error((await res.json()).error); }
    } else {
      const res = await fetch('/api/rbac/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password, fullName, email, roleId }) });
      if (res.ok) { toast.success('User created'); setShowForm(false); await loadUsers(); } else { toast.error((await res.json()).error); }
    }
  }

  async function toggleActive(u: TenantUser) {
    await fetch(`/api/rbac/users/${u.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ active: !u.active }) });
    await loadUsers();
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/rbac/users/${id}`, { method: 'DELETE' });
    if (res.ok) { toast.success('User deleted'); await loadUsers(); } else { toast.error((await res.json()).error); }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
          <p className="text-sm text-muted-foreground">Manage users and assign roles.</p>
        </div>
        <Button onClick={startNew}><Plus className="w-4 h-4 mr-1" /> New User</Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle>{editing ? 'Edit User' : 'New User'}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Username *</Label>
                  <Input value={username} onChange={(e) => setUsername(e.target.value)} disabled={!!editing} required />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{editing ? 'New Password (leave blank to keep)' : 'Password *'}</Label>
                  <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required={!editing} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Full Name *</Label>
                  <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Email</Label>
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Role *</Label>
                  <select value={roleId} onChange={(e) => setRoleId(e.target.value)} required className="w-full h-9 rounded-md border bg-background px-3 text-sm">
                    <option value="">Select role...</option>
                    {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
                <Button type="submit">{editing ? 'Update' : 'Create User'}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {users.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No users yet. Create roles first, then add users.</CardContent></Card>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead><tr className="bg-muted/50 text-left">
              <th className="px-4 py-2.5 font-medium">User</th>
              <th className="px-4 py-2.5 font-medium">Role</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
              <th className="px-4 py-2.5 font-medium">Last Login</th>
              <th className="px-4 py-2.5 font-medium text-right">Actions</th>
            </tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="w-4 h-4 text-primary" />
                      </div>
                      <div>
                        <div className="font-medium">{u.fullName}</div>
                        <div className="text-xs text-muted-foreground">{u.username}{u.email ? ` · ${u.email}` : ''}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3"><span className="px-2 py-0.5 rounded bg-primary/10 text-primary text-xs font-medium">{u.role.name}</span></td>
                  <td className="px-4 py-3">
                    <button onClick={() => toggleActive(u)} className={`flex items-center gap-1 text-xs font-medium ${u.active ? 'text-green-600' : 'text-red-500'}`}>
                      {u.active ? <><UserCheck className="w-3.5 h-3.5" /> Active</> : <><UserX className="w-3.5 h-3.5" /> Inactive</>}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{u.lastLogin ? new Date(u.lastLogin).toLocaleString() : 'Never'}</td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="ghost" size="sm" onClick={() => startEdit(u)}><Edit2 className="w-4 h-4" /></Button>
                    <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(u.id)}><Trash2 className="w-4 h-4" /></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
