'use client';

import { useEffect, useState } from 'react';
import { Building2, Plus, CheckCircle2 } from 'lucide-react';
import { TableSkeleton } from '@/components/TableSkeleton';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { CompanyForm } from '@/components/forms/CompanyForm';

interface Company {
  id: string; name: string; legalName: string | null; gstin: string; pan: string | null;
  stateCode: string; stateName: string; address: string; city: string; pincode: string;
  phone: string | null; email: string | null; invoicePrefix: string; isDefault: boolean;
}

export default function CompanyMasterPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  async function loadCompanies() {
    setLoading(true);
    try {
      const res = await fetch('/api/companies');
      if (res.ok) setCompanies(await res.json());
    } finally { setLoading(false); }
  }

  useEffect(() => { loadCompanies(); }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Company Master</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage your business entities, GSTIN, place of supply, and bank details.
          </p>
        </div>
        {!showForm && (
          <Button onClick={() => setShowForm(true)}>
            <Plus className="w-4 h-4" /> Add Company
          </Button>
        )}
      </div>

      {showForm && (
        <CompanyForm
          onSaved={() => { setShowForm(false); loadCompanies(); }}
          onCancel={() => setShowForm(false)}
        />
      )}

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <TableSkeleton rows={3} columns={4} />
          ) : companies.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Building2 className="w-8 h-8 text-muted-foreground mx-auto" />
              <div className="text-sm font-medium">No companies configured</div>
              <div className="text-sm text-muted-foreground">Add your primary company with GSTIN to start billing.</div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Company</TableHead>
                  <TableHead>GSTIN</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>City</TableHead>
                  <TableHead>Prefix</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {companies.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell className="font-mono text-xs">{c.gstin}</TableCell>
                    <TableCell className="text-muted-foreground">{c.stateName} ({c.stateCode})</TableCell>
                    <TableCell className="text-muted-foreground">{c.city}</TableCell>
                    <TableCell className="font-mono text-xs">{c.invoicePrefix}</TableCell>
                    <TableCell>
                      {c.isDefault && (
                        <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                          <CheckCircle2 className="w-3 h-3 mr-1" /> Default
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
