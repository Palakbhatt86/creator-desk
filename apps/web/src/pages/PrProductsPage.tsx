import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Gift,
  Truck,
  CheckCircle2,
  Plus,
  Package,
  AlertCircle,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useWorkspaceDataStore } from '@/store/workspaceDataStore';
import { apiFetch } from '@/lib/api';
import { cn, formatINR, formatShortDate } from '@/lib/utils';
import { Badge, Button, Card, Modal } from '@/components/ui/primitives';
import {
  DEMO_BRANDS,
  DEMO_PRODUCTS,
  type BrandRecord,
  type ProductRecord,
} from '@/data/demoData';

const CAT_LABELS: Record<
  ProductRecord['category'],
  { label: string; variant: 'violet' | 'emerald' | 'amber' }
> = {
  PR_PACKAGE: { label: 'PR Package', variant: 'violet' },
  GIFTED: { label: 'Gifted', variant: 'emerald' },
  BARTER: { label: 'Barter', variant: 'amber' },
};

export function PrProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { activeWorkspaceId, isDemoMode } = useAuthStore();

  const {
    products: demoProducts,
    setProducts: setDemoProducts,
    brands: storeBrands,
    setBrands: setStoreBrands,
  } = useWorkspaceDataStore();
  const [catFilter, setCatFilter] = useState<string>('ALL');
  const [deliveryFilter, setDeliveryFilter] = useState<'ALL' | 'TRANSIT' | 'DELIVERED'>('ALL');
  const [createOpen, setCreateOpen] = useState(searchParams.get('new') === '1');
  const [showPrDetails, setShowPrDetails] = useState(false);

  const [form, setForm] = useState({
    name: '',
    category: 'PR_PACKAGE' as ProductRecord['category'],
    brandId: '',
    newBrandName: '',
    estimatedValue: '',
    trackingNumber: '',
    expectedDeliveryDate: new Date(Date.now() + 3 * 86400000)
      .toISOString()
      .slice(0, 10),
    postingObligation: false,
    // Extended PR & Barter sheet fields
    collabCode: '',
    quantity: '1',
    productMrp: '',
    shippingPaidBy: 'Brand',
    shippingCost: '',
    dispatchDate: '',
    postingDeadline: '',
    returnRequired: false,
    conditionIssues: '',
    contentUrl: '',
  });

  const { data: apiProducts } = useQuery({
    queryKey: ['products', activeWorkspaceId, isDemoMode],
    queryFn: () =>
      apiFetch<ProductRecord[]>(`/workspaces/${activeWorkspaceId}/products`),
    enabled: !isDemoMode && !!activeWorkspaceId,
  });

  const { data: apiBrands } = useQuery({
    queryKey: ['brands', activeWorkspaceId, isDemoMode],
    queryFn: () =>
      apiFetch<BrandRecord[]>(`/workspaces/${activeWorkspaceId}/brands`),
    enabled: !isDemoMode && !!activeWorkspaceId,
  });

  const products = isDemoMode ? demoProducts : (apiProducts ?? []);
  const brands = isDemoMode ? storeBrands : (apiBrands ?? []);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (catFilter !== 'ALL' && p.category !== catFilter) return false;
      if (deliveryFilter === 'TRANSIT' && p.deliveredAt) return false;
      if (deliveryFilter === 'DELIVERED' && !p.deliveredAt) return false;
      return true;
    });
  }, [products, catFilter, deliveryFilter]);

  const totalValue = products.reduce(
    (sum, p) => sum + Number(p.estimatedValue || 0),
    0,
  );
  const inTransitCount = products.filter((p) => !p.deliveredAt).length;
  const obligationCount = products.filter((p) => p.postingObligation).length;

  const createMutation = useMutation({
    mutationFn: async () => {
      let resolvedBrandId = form.brandId || brands[0]?.id || undefined;
      const typedBrand = form.newBrandName.trim();
      if (typedBrand) {
        if (isDemoMode) {
          const createdBrand: BrandRecord = {
            id: `br-${Date.now()}`,
            name: typedBrand,
            relationshipStatus: 'ACTIVE',
          };
          setStoreBrands((prev) => [createdBrand, ...prev]);
          resolvedBrandId = createdBrand.id;
        } else {
          const createdBrand = await apiFetch<BrandRecord>(
            `/workspaces/${activeWorkspaceId}/brands`,
            {
              method: 'POST',
              body: JSON.stringify({
                name: typedBrand,
                relationshipStatus: 'ACTIVE',
              }),
            },
          );
          resolvedBrandId = createdBrand.id;
        }
      }

      const trackerMeta = {
        collabCode: form.collabCode.trim() || undefined,
        quantity: form.quantity ? Number(form.quantity) : 1,
        productMrp: form.productMrp ? Number(form.productMrp) : undefined,
        shippingPaidBy: form.shippingPaidBy || 'Brand',
        shippingCost: form.shippingCost ? Number(form.shippingCost) : undefined,
        dispatchDate: form.dispatchDate || undefined,
        postingDeadline: form.postingDeadline || undefined,
        returnRequired: form.returnRequired,
        conditionIssues: form.conditionIssues.trim() || undefined,
        contentUrl: form.contentUrl.trim() || undefined,
      };
      const payload = {
        name: form.name.trim(),
        category: form.category,
        brandId: resolvedBrandId,
        estimatedValue: form.estimatedValue
          ? Number(form.estimatedValue)
          : undefined,
        trackingNumber: form.trackingNumber || undefined,
        expectedDeliveryDate: form.expectedDeliveryDate
          ? new Date(form.expectedDeliveryDate).toISOString()
          : undefined,
        postingObligation: form.postingObligation,
        trackerMeta,
      };
      if (isDemoMode) {
        const brand = brands.find((b) => b.id === payload.brandId);
        setDemoProducts((prev) => [
          {
            id: `pr-${Date.now()}`,
            ...payload,
            deliveredAt: null,
            brand: brand ? { id: brand.id, name: brand.name } : null,
          },
          ...prev,
        ]);
        return;
      }
      return apiFetch(`/workspaces/${activeWorkspaceId}/products`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brands'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setCreateOpen(false);
      setShowPrDetails(false);
      if (searchParams.get('new')) {
        searchParams.delete('new');
        setSearchParams(searchParams);
      }
      setForm({
        name: '',
        category: 'PR_PACKAGE',
        brandId: brands[0]?.id || '',
        newBrandName: '',
        estimatedValue: '',
        trackingNumber: '',
        expectedDeliveryDate: new Date(Date.now() + 3 * 86400000)
          .toISOString()
          .slice(0, 10),
        postingObligation: false,
        collabCode: '',
        quantity: '1',
        productMrp: '',
        shippingPaidBy: 'Brand',
        shippingCost: '',
        dispatchDate: '',
        postingDeadline: '',
        returnRequired: false,
        conditionIssues: '',
        contentUrl: '',
      });
    },
  });

  const toggleDelivered = async (product: ProductRecord) => {
    if (isDemoMode) {
      setDemoProducts((prev) =>
        prev.map((p) =>
          p.id === product.id
            ? { ...p, deliveredAt: p.deliveredAt ? null : new Date().toISOString() }
            : p,
        ),
      );
      return;
    }
    await apiFetch(
      `/workspaces/${activeWorkspaceId}/products/${product.id}/deliver`,
      { method: 'PATCH' },
    );
    queryClient.invalidateQueries({ queryKey: ['products'] });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
            PR & Product Inventory
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track incoming PR packages, courier AWB numbers, barter valuation, and posting commitments.
          </p>
        </div>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          Log PR / Product
        </Button>
      </div>

      {/* KPI Strip (2x2 on mobile, 4-col on desktop) */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Card className="p-3.5 sm:p-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-[11px] sm:text-xs font-medium text-slate-500">
              Total Items
            </div>
            <div className="mt-1 font-display text-lg sm:text-xl font-extrabold text-slate-900">
              {products.length}
            </div>
          </div>
          <div className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
            <Package className="h-4 w-4" />
          </div>
        </Card>
        <Card className="p-3.5 sm:p-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-[11px] sm:text-xs font-medium text-slate-500">
              In Transit
            </div>
            <div className="mt-1 font-display text-lg sm:text-xl font-extrabold text-amber-600">
              {inTransitCount}
            </div>
          </div>
          <div className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Truck className="h-4 w-4" />
          </div>
        </Card>
        <Card className="p-3.5 sm:p-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-[11px] sm:text-xs font-medium text-slate-500">
              Est. PR Value
            </div>
            <div className="mt-1 font-display text-lg sm:text-xl font-extrabold text-emerald-600 truncate">
              {formatINR(totalValue)}
            </div>
          </div>
          <div className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <Gift className="h-4 w-4" />
          </div>
        </Card>
        <Card className="p-3.5 sm:p-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-[11px] sm:text-xs font-medium text-slate-500">
              Must Post
            </div>
            <div className="mt-1 font-display text-lg sm:text-xl font-extrabold text-rose-600">
              {obligationCount}
            </div>
          </div>
          <div className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <AlertCircle className="h-4 w-4" />
          </div>
        </Card>
      </div>

      {/* Mobile Clean Dropdowns */}
      <div className="grid grid-cols-2 gap-2.5 md:hidden">
        <select
          aria-label="PR category"
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800"
        >
          <option value="ALL">All Categories</option>
          <option value="PR_PACKAGE">PR Package</option>
          <option value="GIFTED">Gifted</option>
          <option value="BARTER">Barter</option>
        </select>

        <select
          aria-label="Delivery status"
          value={deliveryFilter}
          onChange={(e) =>
            setDeliveryFilter(e.target.value as 'ALL' | 'TRANSIT' | 'DELIVERED')
          }
          className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800"
        >
          <option value="ALL">All Statuses</option>
          <option value="TRANSIT">In Transit</option>
          <option value="DELIVERED">✓ Delivered</option>
        </select>
      </div>

      {/* Desktop Filters */}
      <div className="hidden md:flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['ALL', 'PR_PACKAGE', 'GIFTED', 'BARTER'] as const).map((c) => (
            <button
              key={c}
              onClick={() => setCatFilter(c)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
                catFilter === c
                  ? 'bg-violet-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50',
              )}
            >
              {c === 'ALL' ? 'All Categories' : CAT_LABELS[c].label}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          {(
            [
              { id: 'ALL', label: 'All' },
              { id: 'TRANSIT', label: 'In Transit' },
              { id: 'DELIVERED', label: 'Delivered' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => setDeliveryFilter(f.id)}
              className={cn(
                'rounded-lg px-3 py-1 text-xs font-semibold transition cursor-pointer',
                deliveryFilter === f.id
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Product Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((item) => {
          const cat = CAT_LABELS[item.category];
          const isDelivered = !!item.deliveredAt;
          return (
            <Card key={item.id} className="p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={cat.variant}>{cat.label}</Badge>
                      {item.postingObligation && (
                        <Badge variant="rose">Posting Required</Badge>
                      )}
                      {isDelivered ? (
                        <Badge variant="emerald">Delivered</Badge>
                      ) : (
                        <Badge variant="amber">In Transit</Badge>
                      )}
                    </div>
                    <h3 className="mt-2 font-display text-base font-bold text-slate-900">
                      {item.name}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {item.brandName || item.brand?.name || 'Brand PR'}
                      {item.collaboration
                        ? ` · Linked to ${item.collaboration.title}`
                        : ''}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] uppercase text-slate-400 font-semibold">
                      Est. Value
                    </div>
                    <div className="font-display text-base font-extrabold text-slate-900">
                      {formatINR(item.estimatedValue)}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                  {item.trackingNumber && (
                    <span>
                      Tracking:{' '}
                      <strong className="font-mono text-slate-800">
                        {item.trackingNumber}
                      </strong>
                    </span>
                  )}
                  <span>
                    {isDelivered ? 'Received: ' : 'Expected: '}
                    <strong className="text-slate-800">
                      {formatShortDate(
                        item.deliveredAt || item.expectedDeliveryDate,
                      )}
                    </strong>
                  </span>
                  {item.trackerMeta?.collabCode && (
                    <span className="font-mono font-bold text-violet-700">
                      {item.trackerMeta.collabCode}
                    </span>
                  )}
                  {item.trackerMeta?.quantity && Number(item.trackerMeta.quantity) > 1 && (
                    <span>
                      Qty: <strong className="text-slate-800">{item.trackerMeta.quantity}</strong>
                    </span>
                  )}
                  {item.trackerMeta?.productMrp && (
                    <span>
                      MRP: <strong className="text-slate-800">{formatINR(item.trackerMeta.productMrp)}</strong>
                    </span>
                  )}
                  {item.trackerMeta?.shippingPaidBy && (
                    <span>
                      Shipping: <strong className="text-slate-800">{item.trackerMeta.shippingPaidBy}</strong>
                      {item.trackerMeta.shippingCost
                        ? ` (${formatINR(item.trackerMeta.shippingCost)})`
                        : ''}
                    </span>
                  )}
                  {item.trackerMeta?.postingDeadline && (
                    <span>
                      Post By:{' '}
                      <strong className="text-rose-700">
                        {formatShortDate(item.trackerMeta.postingDeadline)}
                      </strong>
                    </span>
                  )}
                  {item.trackerMeta?.returnRequired && (
                    <span className="font-semibold text-amber-700">Return Required</span>
                  )}
                </div>
                {item.trackerMeta?.conditionIssues && (
                  <p className="mt-2 text-xs text-slate-500">
                    Condition / Notes: {item.trackerMeta.conditionIssues}
                  </p>
                )}
              </div>

              <div className="flex justify-end">
                <Button
                  size="sm"
                  variant={isDelivered ? 'secondary' : 'primary'}
                  onClick={() => toggleDelivered(item)}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {isDelivered ? 'Mark In Transit' : 'Mark Received'}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Log PR / Product Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Log PR Package or Barter Product"
        subtitle="Track delivery status, valuation, and unboxing/posting commitments."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Product / PR Box Name *
            </label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Enter product or PR box name"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Brand
              </label>
              {brands.length > 0 && !form.newBrandName ? (
                <div className="space-y-1.5">
                  <select
                    value={form.brandId || brands[0]?.id || ''}
                    onChange={(e) => setForm({ ...form, brandId: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  >
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                  <input
                    value={form.newBrandName}
                    onChange={(e) =>
                      setForm({ ...form, newBrandName: e.target.value })
                    }
                    placeholder="Or type a new brand name"
                    className="w-full rounded-lg border border-dashed border-slate-300 bg-slate-50/60 px-2.5 py-1.5 text-[11px]"
                  />
                </div>
              ) : (
                <input
                  value={form.newBrandName}
                  onChange={(e) =>
                    setForm({ ...form, newBrandName: e.target.value })
                  }
                  placeholder="Enter brand name"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({
                    ...form,
                    category: e.target.value as ProductRecord['category'],
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="PR_PACKAGE">PR Package</option>
                <option value="GIFTED">Gifted</option>
                <option value="BARTER">Barter</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Estimated Value (₹)
              </label>
              <input
                type="number"
                value={form.estimatedValue}
                onChange={(e) =>
                  setForm({ ...form, estimatedValue: e.target.value })
                }
                placeholder="Enter estimated value"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Courier Tracking #
              </label>
              <input
                value={form.trackingNumber}
                onChange={(e) =>
                  setForm({ ...form, trackingNumber: e.target.value })
                }
                placeholder="Enter courier tracking / AWB number"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Expected Delivery Date
            </label>
            <input
              type="date"
              value={form.expectedDeliveryDate}
              onChange={(e) =>
                setForm({ ...form, expectedDeliveryDate: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.postingObligation}
              onChange={(e) =>
                setForm({ ...form, postingObligation: e.target.checked })
              }
              className="rounded border-slate-300 text-violet-600"
            />
            Has unboxing / posting commitment
          </label>

          <button
            type="button"
            onClick={() => setShowPrDetails((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-700 cursor-pointer"
          >
            {showPrDetails ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
            Add PR & Barter details (Qty, MRP, Shipping, Deadline)
          </button>

          {showPrDetails && (
            <div className="space-y-3 rounded-xl bg-slate-50 p-3.5 border border-slate-200/70">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Collab ID
                  </label>
                  <input
                    value={form.collabCode}
                    onChange={(e) =>
                      setForm({ ...form, collabCode: e.target.value })
                    }
                    placeholder="Enter ID (e.g. COL001)"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Product Quantity
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.quantity}
                    onChange={(e) =>
                      setForm({ ...form, quantity: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Product MRP (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.productMrp}
                    onChange={(e) =>
                      setForm({ ...form, productMrp: e.target.value })
                    }
                    placeholder="Enter MRP"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Shipping Paid By
                  </label>
                  <select
                    value={form.shippingPaidBy}
                    onChange={(e) =>
                      setForm({ ...form, shippingPaidBy: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                  >
                    <option value="Brand">Brand</option>
                    <option value="Creator">Creator</option>
                    <option value="Agency">PR Agency</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Shipping Cost (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.shippingCost}
                    onChange={(e) =>
                      setForm({ ...form, shippingCost: e.target.value })
                    }
                    placeholder="Enter shipping cost"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Posting Deadline
                  </label>
                  <input
                    type="date"
                    value={form.postingDeadline}
                    onChange={(e) =>
                      setForm({ ...form, postingDeadline: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Condition / Notes
                </label>
                <input
                  value={form.conditionIssues}
                  onChange={(e) =>
                    setForm({ ...form, conditionIssues: e.target.value })
                  }
                  placeholder="Enter condition or unboxing notes"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.returnRequired}
                  onChange={(e) =>
                    setForm({ ...form, returnRequired: e.target.checked })
                  }
                />
                Product return required after shoot
              </label>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCreateOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Save Product</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
