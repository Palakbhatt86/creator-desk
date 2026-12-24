import React, { useMemo, useState } from 'react';
import {
  FileText,
  Plus,
  Search,
  ExternalLink,
  Trash2,
  FolderOpen,
} from 'lucide-react';
import { cn, formatShortDate } from '@/lib/utils';
import { Badge, Button, Card, Modal } from '@/components/ui/primitives';

interface FileDocItem {
  id: string;
  title: string;
  type: 'BRIEF' | 'CONTRACT' | 'INVOICE' | 'PAYMENT_RECEIPT' | 'REFERENCE';
  brand: string;
  url: string;
  addedAt: string;
}

const INITIAL_FILES: FileDocItem[] = [
  {
    id: 'f-1',
    title: 'Nykaa Winter Glow — Official Campaign Brief.pdf',
    type: 'BRIEF',
    brand: 'Nykaa',
    url: 'https://drive.google.com',
    addedAt: new Date(Date.now() - 4 * 86400000).toISOString(),
  },
  {
    id: 'f-2',
    title: 'Dot & Key — Signed Creator Agreement & Exclusivity.pdf',
    type: 'CONTRACT',
    brand: 'Dot & Key',
    url: 'https://drive.google.com',
    addedAt: new Date(Date.now() - 7 * 86400000).toISOString(),
  },
  {
    id: 'f-3',
    title: 'INV-2026-019 — Plum Goodness Invoice.pdf',
    type: 'INVOICE',
    brand: 'Plum Goodness',
    url: 'https://drive.google.com',
    addedAt: new Date(Date.now() - 18 * 86400000).toISOString(),
  },
  {
    id: 'f-4',
    title: 'Minimalist — 60-Day Paid Ad Whitelisting Addendum.pdf',
    type: 'CONTRACT',
    brand: 'Minimalist',
    url: 'https://drive.google.com',
    addedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
];

const TYPE_META: Record<
  FileDocItem['type'],
  { label: string; variant: 'violet' | 'emerald' | 'amber' | 'sky' | 'slate' }
> = {
  BRIEF: { label: 'Brief', variant: 'violet' },
  CONTRACT: { label: 'Contract', variant: 'amber' },
  INVOICE: { label: 'Invoice', variant: 'sky' },
  PAYMENT_RECEIPT: { label: 'Receipt', variant: 'emerald' },
  REFERENCE: { label: 'Reference', variant: 'slate' },
};

export function FileManagerPage() {
  const [files, setFiles] = useState(INITIAL_FILES);
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  const [form, setForm] = useState({
    title: '',
    type: 'BRIEF' as FileDocItem['type'],
    brand: '',
    url: '',
  });

  const filtered = useMemo(() => {
    return files.filter((f) => {
      if (typeFilter !== 'ALL' && f.type !== typeFilter) return false;
      if (
        search &&
        !f.title.toLowerCase().includes(search.toLowerCase()) &&
        !f.brand.toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [files, typeFilter, search]);

  const addFile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setFiles((prev) => [
      {
        id: `f-${Date.now()}`,
        title: form.title.trim(),
        type: form.type,
        brand: form.brand || 'General',
        url: form.url || 'https://drive.google.com',
        addedAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    setForm({ title: '', type: 'BRIEF', brand: '', url: '' });
    setAddOpen(false);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
            Files & Contracts
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Keep brand briefs, signed contracts, invoices, and Drive links organized in one vault.
          </p>
        </div>
        <Button size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" />
          Add File / Link
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search briefs, contracts, brands..."
            className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm focus:border-violet-500 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', 'BRIEF', 'CONTRACT', 'INVOICE', 'PAYMENT_RECEIPT', 'REFERENCE'] as const).map(
            (t) => (
              <button
                key={t}
                onClick={() => setTypeFilter(t)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
                  typeFilter === t
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50',
                )}
              >
                {t === 'ALL' ? 'All' : TYPE_META[t].label}
              </button>
            ),
          )}
        </div>
      </div>

      <Card className="divide-y divide-slate-100 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <FolderOpen className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-xs text-slate-500">No files match your filter.</p>
          </div>
        ) : (
          filtered.map((f) => (
            <div
              key={f.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50/70"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-900">
                    {f.title}
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                    <Badge variant={TYPE_META[f.type].variant}>
                      {TYPE_META[f.type].label}
                    </Badge>
                    <span>{f.brand}</span>
                    <span>·</span>
                    <span>{formatShortDate(f.addedAt)}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={f.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Open <ExternalLink className="h-3 w-3" />
                </a>
                <button
                  onClick={() =>
                    setFiles((prev) => prev.filter((x) => x.id !== f.id))
                  }
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </Card>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add File or Drive Link"
        maxWidth="max-w-md"
      >
        <form onSubmit={addFile} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              File Name *
            </label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Enter file name (e.g. Campaign Contract.pdf)"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category
              </label>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm({
                    ...form,
                    type: e.target.value as FileDocItem['type'],
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="BRIEF">Brand Brief</option>
                <option value="CONTRACT">Contract</option>
                <option value="INVOICE">Invoice</option>
                <option value="PAYMENT_RECEIPT">Payment Receipt</option>
                <option value="REFERENCE">Video / Moodboard Reference</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Brand
              </label>
              <input
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                placeholder="Enter brand name"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Google Drive / File URL
            </label>
            <input
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              placeholder="Enter Google Drive or file URL"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setAddOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Save File</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
