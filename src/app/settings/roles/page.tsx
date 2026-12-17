'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Plus, Trash2, Edit2, Shield, Users } from 'lucide-react';

interface Permission { module: string; permission: string; }
interface Role { id: string; name: string; description: string | null; isSystem: boolean; permissions: Permission[]; _count: { users: number }; }

const MODULES = [
  { key: 'dashboard', label: 'Dashboard', group: 'General' },
  { key: 'company', label: 'Company Master', group: 'Masters' },
  { key: 'items', label: 'Items & GST', group: 'Masters' },
  { key: 'ledgers', label: 'Ledgers', group: 'Masters' },
  { key: 'sales_enquiry', label: 'Enquiry', group: 'Sales' },
  { key: 'sales_quotation', label: 'Quotation', group: 'Sales' },
  { key: 'sales_proforma', label: 'Proforma', group: 'Sales' },
  { key: 'sales_challan', label: 'Challan', group: 'Sales' },
  { key: 'sales_invoice', label: 'Invoice', group: 'Sales' },
  { key: 'sales_return', label: 'Return', group: 'Sales' },
  { key: 'purchase_order', label: 'Order', group: 'Purchase' },
  { key: 'purchase_grn', label: 'GRN', group: 'Purchase' },
  { key: 'purchase_invoice', label: 'Invoice', group: 'Purchase' },
  { key: 'purchase_return', label: 'Return', group: 'Purchase' },
  { key: 'inventory', label: 'Stock Overview', group: 'Inventory' },
  { key: 'inventory_movements', label: 'Movements', group: 'Inventory' },
  { key: 'reports', label: 'Reports', group: 'Reports' },
  { key: 'support', label: 'Support', group: 'General' },
  { key: 'settings', label: 'Settings & Users', group: 'Admin' },
];

const PERMS = ['VIEW', 'CREATE', 'EDIT', 'DELETE', 'FULL'];
const groups = [...new Set(MODULES.map((m) => m.group))];

export default function RolesPage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [editing, setEditing] = useState<Role | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [perms, setPerms] = useState<Record<string, string>>({});

  async function load() {
    const res = await fetch('/api/rbac/roles');
    if (res.ok) setRoles(await res.json());
  }
  useEffect(() => { load(); }, []);

  function startNew() {
    setEditing(null); setName(''); setDesc(''); setPerms({}); setShowForm(true);
  }

  function startEdit(r: Role) {
    setEditing(r); setName(r.name); setDesc(r.description || '');
    const p: Record<string, string> = {};
    r.permissions.forEach((rp) => { p[rp.module] = rp.permission; });
    setPerms(p); setShowForm(true);
  }

  function togglePerm(mod: string, level: string) {
    setPerms((prev) => {
      const next = { ...prev };
      if (next[mod] === level) { delete next[mod]; } else { next[mod] = level; }
      return next;
    });
  }

  function setGroupPerm(group: string, level: string) {
    setPerms((prev) => {
      const next = { ...prev };
      MODULES.filter((m) => m.group === group).forEach((m) => { next[m.key] = level; });
      return next;
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const permissions = Object.entries(perms).map(([module, permission]) => ({ module, permission }));
    if (editing) {
      const res = await fetch(`/api/rbac/roles/${editing.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, description: desc, permissions }) });
      if (res.ok) { toast.success('Role updated'); setShowForm(false); await load(); } else { toast.error((await res.json()).error); }
    } else {
      const res = await fetch('/api/rbac/roles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, description: desc, permissions }) });
      if (res.ok) { toast.success('Role created'); setShowForm(false); await load(); } else { toast.error((await res.json()).error); }
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/rbac/roles/${id}`, { method: 'DELETE' });
    if (res.ok) { toast.success('Role deleted'); await load(); } else { toast.error((await res.json()).error); }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Roles & Permissions</h1>
          <p className="text-sm text-muted-foreground">Define custom roles and assign module-level permissions.</p>
        </div>
        <Button onClick={startNew}><Plus className="w-4 h-4 mr-1" /> New Role</Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader><CardTitle>{editing ? 'Edit Role' : 'New Role'}</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">Role Name *</Label>
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Sales Manager" required />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Description</Label>
                  <Input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Can manage sales and view reports" />
                </div>
              </div>

              <div>
                <Label className="text-xs mb-3 block">Module Permissions</Label>
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted/50">
                        <th className="text-left px-3 py-2 font-medium">Module</th>
                        {PERMS.map((p) => <th key={p} className="px-3 py-2 font-medium text-center w-20">{p}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {groups.map((g) => (
                        <>
                          <tr key={g} className="bg-muted/20">
                            <td className="px-3 py-1.5 font-semibold text-xs uppercase tracking-wider text-muted-foreground">{g}</td>
                            {PERMS.map((p) => (
                              <td key={p} className="text-center">
                                <button type="button" onClick={() => setGroupPerm(g, p)} className="text-[10px] text-muted-foreground hover:text-primary">All</button>
                              </td>
                            ))}
                          </tr>
                          {MODULES.filter((m) => m.group === g).map((m) => (
                            <tr key={m.key} className="border-t border-border/50">
                              <td className="px-3 py-1.5 pl-6">{m.label}</td>
                              {PERMS.map((p) => (
                                <td key={p} className="text-center">
                                  <input type="radio" name={`perm-${m.key}`} checked={perms[m.key] === p} onChange={() => togglePerm(m.key, p)} className="accent-primary" />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
                <Button type="submit">{editing ? 'Update Role' : 'Create Role'}</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {roles.length === 0 ? (
        <Card><CardContent className="py-12 text-center text-muted-foreground">No roles defined yet. Create one to get started.</CardContent></Card>
      ) : (
        <div className="grid gap-3">
          {roles.map((r) => (
            <Card key={r.id}>
              <CardContent className="py-4 flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Shield className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-sm">{r.name}</h3>
                    {r.isSystem && <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">System</span>}
                  </div>
                  <p className="text-xs text-muted-foreground">{r.description || 'No description'}</p>
                  <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                    <span><Users className="w-3 h-3 inline mr-1" />{r._count.users} users</span>
                    <span>{r.permissions.length} permissions</span>
                  </div>
                </div>
                {!r.isSystem && (
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => startEdit(r)}><Edit2 className="w-4 h-4" /></Button>
                    <Button variant="ghost" size="sm" className="text-destructive" onClick={() => handleDelete(r.id)}><Trash2 className="w-4 h-4" /></Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
