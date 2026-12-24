import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Search,
  Building2,
  Mail,
  Phone,
  Globe,
  UserPlus,
  Trash2,
  Briefcase,
  Instagram,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useWorkspaceDataStore } from '@/store/workspaceDataStore';
import { apiFetch } from '@/lib/api';
import { cn, formatINR } from '@/lib/utils';
import { Badge, Button, Card, Modal } from '@/components/ui/primitives';
import {
  DEMO_BRANDS,
  type BrandContactRecord,
  type BrandRecord,
} from '@/data/demoData';

const STATUS_META: Record<
  BrandRecord['relationshipStatus'],
  { label: string; variant: 'emerald' | 'sky' | 'slate' | 'rose' }
> = {
  ACTIVE: { label: 'Active Partner', variant: 'emerald' },
  PROSPECT: { label: 'Prospect', variant: 'sky' },
  PAST: { label: 'Past Brand', variant: 'slate' },
  DO_NOT_WORK: { label: 'Do Not Work', variant: 'rose' },
};

export function BrandsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { activeWorkspaceId, isDemoMode } = useAuthStore();

  const {
    brands: demoBrands,
    setBrands: setDemoBrands,
    collaborations: storeCollaborations,
  } = useWorkspaceDataStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedBrand, setSelectedBrand] = useState<BrandRecord | null>(null);

  const [form, setForm] = useState({
    name: '',
    category: 'Beauty & Cosmetics',
    website: '',
    instagramHandle: '',
    agencyName: '',
    relationshipStatus: 'ACTIVE' as BrandRecord['relationshipStatus'],
    notes: '',
    contactName: '',
    contactEmail: '',
    contactPhone: '',
  });

  const [contactForm, setContactForm] = useState({
    name: '',
    role: '',
    email: '',
    phone: '',
    instagram: '',
  });

  const { data: apiBrands } = useQuery({
    queryKey: ['brands', activeWorkspaceId, isDemoMode],
    queryFn: async () => {
      if (isDemoMode || !activeWorkspaceId) return demoBrands;
      return apiFetch<BrandRecord[]>(`/workspaces/${activeWorkspaceId}/brands`);
    },
    enabled: !isDemoMode && !!activeWorkspaceId,
  });

  const rawBrands = isDemoMode ? demoBrands : (apiBrands ?? []);
  const brands = rawBrands.map((b) => {
    const brandDeals = storeCollaborations.filter((c) => c.brandId === b.id);
    if (!isDemoMode) return b;
    return {
      ...b,
      _count: { collaborations: brandDeals.length },
      totalRevenue: brandDeals.reduce(
        (sum, d) => sum + Number(d.finalAmount ?? d.offeredAmount ?? 0),
        0,
      ),
    };
  });

  const filteredBrands = useMemo(() => {
    return brands.filter((b) => {
      if (statusFilter !== 'ALL' && b.relationshipStatus !== statusFilter)
        return false;
      if (
        search &&
        !b.name.toLowerCase().includes(search.toLowerCase()) &&
        !(b.category || '').toLowerCase().includes(search.toLowerCase()) &&
        !(b.agencyName || '').toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [brands, search, statusFilter]);

  const createBrandMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: form.name.trim(),
        category: form.category || undefined,
        website: form.website || undefined,
        instagramHandle: form.instagramHandle || undefined,
        agencyName: form.agencyName || undefined,
        relationshipStatus: form.relationshipStatus,
        notes: form.notes || undefined,
        contactName: form.contactName || undefined,
        contactEmail: form.contactEmail || undefined,
        contactPhone: form.contactPhone || undefined,
      };

      if (isDemoMode) {
        const created: BrandRecord = {
          id: `br-${Date.now()}`,
          name: payload.name,
          category: payload.category,
          website: payload.website,
          instagramHandle: payload.instagramHandle,
          agencyName: payload.agencyName,
          relationshipStatus: payload.relationshipStatus,
          notes: payload.notes,
          contacts: payload.contactName
            ? [
                {
                  id: `bc-${Date.now()}`,
                  name: payload.contactName,
                  email: payload.contactEmail,
                  phone: payload.contactPhone,
                  isPrimary: true,
                },
              ]
            : [],
          _count: { collaborations: 0 },
          totalRevenue: 0,
        };
        setDemoBrands((prev) => [created, ...prev]);
        return;
      }

      return apiFetch(`/workspaces/${activeWorkspaceId}/brands`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brands'] });
      setCreateOpen(false);
      setForm({
        name: '',
        category: 'Beauty & Cosmetics',
        website: '',
        instagramHandle: '',
        agencyName: '',
        relationshipStatus: 'ACTIVE',
        notes: '',
        contactName: '',
        contactEmail: '',
        contactPhone: '',
      });
    },
  });

  const addContactMutation = useMutation({
    mutationFn: async (brandId: string) => {
      const payload = {
        name: contactForm.name.trim(),
        role: contactForm.role || undefined,
        email: contactForm.email || undefined,
        phone: contactForm.phone || undefined,
        instagram: contactForm.instagram || undefined,
        isPrimary: false,
      };
      if (isDemoMode) {
        const newContact: BrandContactRecord = {
          id: `bc-${Date.now()}`,
          ...payload,
        };
        setDemoBrands((prev) =>
          prev.map((b) =>
            b.id === brandId
              ? { ...b, contacts: [...(b.contacts || []), newContact] }
              : b,
          ),
        );
        setSelectedBrand((prev) =>
          prev
            ? { ...prev, contacts: [...(prev.contacts || []), newContact] }
            : null,
        );
        return;
      }
      const created = await apiFetch<BrandContactRecord>(
        `/workspaces/${activeWorkspaceId}/brands/${brandId}/contacts`,
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
      );
      setSelectedBrand((prev) =>
        prev ? { ...prev, contacts: [...(prev.contacts || []), created] } : null,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brands'] });
      setContactForm({ name: '', role: '', email: '', phone: '', instagram: '' });
    },
  });

  const deleteBrand = async (id: string) => {
    if (isDemoMode) {
      setDemoBrands((prev) => prev.filter((b) => b.id !== id));
      setSelectedBrand(null);
      return;
    }
    await apiFetch(`/workspaces/${activeWorkspaceId}/brands/${id}`, {
      method: 'DELETE',
    });
    queryClient.invalidateQueries({ queryKey: ['brands'] });
    setSelectedBrand(null);
  };

  const activeCount = brands.filter((b) => b.relationshipStatus === 'ACTIVE').length;
  const prospectCount = brands.filter((b) => b.relationshipStatus === 'PROSPECT').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
            Brand CRM
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Your complete database of brands, PR agencies, key contacts, and deal history.
          </p>
        </div>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          Add Brand
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">Total Brands</div>
            <div className="mt-1 font-display text-2xl font-extrabold text-slate-900">
              {brands.length}
            </div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
            <Building2 className="h-5 w-5" />
          </div>
        </Card>
        <Card className="p-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">Active Partners</div>
            <div className="mt-1 font-display text-2xl font-extrabold text-emerald-600">
              {activeCount}
            </div>
          </div>
          <Badge variant="emerald">Working</Badge>
        </Card>
        <Card className="p-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-medium text-slate-500">Prospects & PR Lists</div>
            <div className="mt-1 font-display text-2xl font-extrabold text-sky-600">
              {prospectCount}
            </div>
          </div>
          <Badge variant="sky">Pitching</Badge>
        </Card>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search brand, category, or agency..."
            className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm focus:border-violet-500 focus:outline-none"
          />
        </div>
        {/* Mobile Status Dropdown */}
        <select
          aria-label="Brand status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="md:hidden h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800"
        >
          <option value="ALL">All Brands</option>
          <option value="ACTIVE">Active Partner</option>
          <option value="PROSPECT">Prospect</option>
          <option value="PAST">Past Brand</option>
          <option value="DO_NOT_WORK">Do Not Work</option>
        </select>

        {/* Desktop Status Pills */}
        <div className="hidden md:flex flex-wrap items-center gap-1.5">
          {(['ALL', 'ACTIVE', 'PROSPECT', 'PAST', 'DO_NOT_WORK'] as const).map(
            (st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
                  statusFilter === st
                    ? 'bg-violet-600 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50',
                )}
              >
                {st === 'ALL' ? 'All' : STATUS_META[st].label}
              </button>
            ),
          )}
        </div>
      </div>

      {/* Brand Directory Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filteredBrands.map((brand) => {
          const primaryContact =
            brand.contacts?.find((c) => c.isPrimary) || brand.contacts?.[0];
          const meta = STATUS_META[brand.relationshipStatus];
          return (
            <Card
              key={brand.id}
              onClick={() => setSelectedBrand(brand)}
              className="p-5 hover:border-violet-300 hover:shadow-md transition cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-100 to-indigo-100 font-display text-sm font-extrabold text-violet-700">
                      {brand.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-base font-bold text-slate-900">
                        {brand.name}
                      </h3>
                      <p className="truncate text-xs text-slate-500">
                        {brand.category || 'Brand'}
                        {brand.agencyName ? ` · ${brand.agencyName}` : ''}
                      </p>
                    </div>
                  </div>
                  <Badge variant={meta.variant}>{meta.label}</Badge>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                  {brand.instagramHandle && (
                    <div className="flex items-center gap-2">
                      <Instagram className="h-3.5 w-3.5 text-pink-500" />
                      <span>{brand.instagramHandle}</span>
                    </div>
                  )}
                  {primaryContact && (
                    <div className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      <span className="truncate">
                        {primaryContact.name}
                        {primaryContact.email ? ` (${primaryContact.email})` : ''}
                      </span>
                    </div>
                  )}
                </div>

                {brand.notes && (
                  <p className="mt-3 line-clamp-2 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">
                    {brand.notes}
                  </p>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">
                  <strong className="text-slate-800">
                    {brand._count?.collaborations ?? 0}
                  </strong>{' '}
                  deals
                  {brand.totalRevenue ? ` · ${formatINR(brand.totalRevenue)}` : ''}
                </span>
                <span className="font-semibold text-violet-600">
                  Open Profile →
                </span>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Add Brand Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Brand to CRM"
        subtitle="Save brand details, PR agency, and primary point of contact."
        maxWidth="max-w-2xl"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createBrandMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Brand Name *
              </label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Enter brand name"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category
              </label>
              <input
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="Enter category (e.g. Beauty, Fashion, Tech)"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Instagram Handle
              </label>
              <input
                value={form.instagramHandle}
                onChange={(e) =>
                  setForm({ ...form, instagramHandle: e.target.value })
                }
                placeholder="Enter Instagram handle"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                PR / Talent Agency
              </label>
              <input
                value={form.agencyName}
                onChange={(e) =>
                  setForm({ ...form, agencyName: e.target.value })
                }
                placeholder="Enter PR or talent agency name"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Relationship Status
              </label>
              <select
                value={form.relationshipStatus}
                onChange={(e) =>
                  setForm({
                    ...form,
                    relationshipStatus: e.target
                      .value as BrandRecord['relationshipStatus'],
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="ACTIVE">Active Partner</option>
                <option value="PROSPECT">Prospect</option>
                <option value="PAST">Past Brand</option>
                <option value="DO_NOT_WORK">Do Not Work</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Website
            </label>
            <input
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
              placeholder="Enter brand website URL"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-3">
            <div className="text-xs font-bold text-slate-800">
              Primary Contact (Optional)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                value={form.contactName}
                onChange={(e) =>
                  setForm({ ...form, contactName: e.target.value })
                }
                placeholder="Enter contact name"
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
              <input
                type="email"
                value={form.contactEmail}
                onChange={(e) =>
                  setForm({ ...form, contactEmail: e.target.value })
                }
                placeholder="Enter email address"
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
              <input
                value={form.contactPhone}
                onChange={(e) =>
                  setForm({ ...form, contactPhone: e.target.value })
                }
                placeholder="Enter phone or WhatsApp number"
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Personal Notes (Rates, Payment Terms, Feedback)
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Enter negotiation notes, payment terms, or preferences"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={createBrandMutation.isPending}>
              {createBrandMutation.isPending ? 'Saving...' : 'Save Brand'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Brand Profile & Contacts Modal */}
      <Modal
        open={!!selectedBrand}
        onClose={() => setSelectedBrand(null)}
        title={selectedBrand?.name || 'Brand Profile'}
        subtitle={`${selectedBrand?.category || 'Brand'}${selectedBrand?.agencyName ? ` · Agency: ${selectedBrand.agencyName}` : ''}`}
        maxWidth="max-w-2xl"
      >
        {selectedBrand && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={STATUS_META[selectedBrand.relationshipStatus].variant}
                >
                  {STATUS_META[selectedBrand.relationshipStatus].label}
                </Badge>
                {selectedBrand.instagramHandle && (
                  <Badge variant="slate">{selectedBrand.instagramHandle}</Badge>
                )}
                {selectedBrand.website && (
                  <a
                    href={selectedBrand.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-violet-600 hover:underline"
                  >
                    <Globe className="h-3.5 w-3.5" />
                    Website
                  </a>
                )}
              </div>
              <Button
                size="sm"
                onClick={() => {
                  const id = selectedBrand.id;
                  setSelectedBrand(null);
                  navigate(`/collaborations?new=1&brandId=${id}`);
                }}
              >
                <Briefcase className="h-3.5 w-3.5" />
                Start Deal
              </Button>
            </div>

            {selectedBrand.notes && (
              <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700 leading-relaxed">
                <div className="font-bold text-slate-900 mb-1">
                  Negotiation & Brand Notes
                </div>
                {selectedBrand.notes}
              </div>
            )}

            {/* Contacts List */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                Contacts ({selectedBrand.contacts?.length || 0})
              </h4>
              <div className="space-y-2">
                {(selectedBrand.contacts || []).map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {c.name}{' '}
                        {c.role && (
                          <span className="font-normal text-slate-500">
                            · {c.role}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                        {c.email && (
                          <span className="flex items-center gap-1">
                            <Mail className="h-3 w-3 text-slate-400" />
                            {c.email}
                          </span>
                        )}
                        {c.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3 text-slate-400" />
                            {c.phone}
                          </span>
                        )}
                      </div>
                    </div>
                    {c.isPrimary && <Badge variant="violet">Primary</Badge>}
                  </div>
                ))}
              </div>

              {/* Inline Add Contact */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!contactForm.name.trim()) return;
                  addContactMutation.mutate(selectedBrand.id);
                }}
                className="mt-3 rounded-xl border border-dashed border-slate-300 p-3 space-y-2.5"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <UserPlus className="h-3.5 w-3.5 text-violet-600" />
                  Add Contact Person
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    required
                    value={contactForm.name}
                    onChange={(e) =>
                      setContactForm({ ...contactForm, name: e.target.value })
                    }
                    placeholder="Enter full name *"
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    value={contactForm.role}
                    onChange={(e) =>
                      setContactForm({ ...contactForm, role: e.target.value })
                    }
                    placeholder="Enter role (e.g. PR Manager)"
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="email"
                    value={contactForm.email}
                    onChange={(e) =>
                      setContactForm({ ...contactForm, email: e.target.value })
                    }
                    placeholder="Enter email address"
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    value={contactForm.phone}
                    onChange={(e) =>
                      setContactForm({ ...contactForm, phone: e.target.value })
                    }
                    placeholder="Enter phone or WhatsApp number"
                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div className="flex justify-end">
                  <Button size="sm" type="submit" disabled={addContactMutation.isPending}>
                    Add Contact
                  </Button>
                </div>
              </form>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <Button
                variant="ghost"
                size="sm"
                className="text-rose-600 hover:bg-rose-50"
                onClick={() => deleteBrand(selectedBrand.id)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Brand
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSelectedBrand(null)}
              >
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
