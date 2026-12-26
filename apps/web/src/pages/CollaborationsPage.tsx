import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  LayoutGrid,
  List,
  ShieldCheck,
  Search,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Trash2,
  ChevronDown,
  ChevronRight,
  Clock,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useWorkspaceDataStore } from '@/store/workspaceDataStore';
import { apiFetch } from '@/lib/api';
import { cn, formatINR, formatShortDate } from '@/lib/utils';
import { Badge, Button, Card, Modal } from '@/components/ui/primitives';
import {
  DEMO_BRANDS,
  DEMO_COLLABORATIONS,
  DEMO_PAYMENTS,
  DEMO_USAGE_RIGHTS,
  type BrandRecord,
  type CollaborationRecord,
  type DeliverableRecord,
  type PaymentRecord,
  type UsageRightRecord,
} from '@/data/demoData';

const SIMPLE_COLUMNS: {
  id: string;
  label: string;
  dot: string;
  stages: CollaborationRecord['stage'][];
  nextStage?: CollaborationRecord['stage'];
}[] = [
  {
    id: 'talking',
    label: 'Talking',
    dot: 'bg-amber-400',
    stages: ['INQUIRY', 'NEGOTIATION'],
    nextStage: 'IN_PROGRESS',
  },
  {
    id: 'working',
    label: 'Working On It',
    dot: 'bg-violet-600',
    stages: ['CONFIRMED', 'IN_PROGRESS', 'DRAFT_SUBMITTED', 'APPROVAL'],
    nextStage: 'PAYMENT_PENDING',
  },
  {
    id: 'payment',
    label: 'Waiting for Money',
    dot: 'bg-rose-500',
    stages: ['PUBLISHED', 'PAYMENT_PENDING'],
    nextStage: 'COMPLETED',
  },
  {
    id: 'done',
    label: 'Done',
    dot: 'bg-emerald-500',
    stages: ['COMPLETED'],
  },
];

const TYPE_VARIANTS: Record<
  CollaborationRecord['type'],
  'violet' | 'emerald' | 'amber' | 'sky' | 'rose'
> = {
  PAID: 'emerald',
  UGC: 'violet',
  PR: 'rose',
  BARTER: 'amber',
  AFFILIATE: 'sky',
};

const RIGHT_LABELS: Record<UsageRightRecord['type'], string> = {
  ORGANIC: 'Organic Repost',
  PAID_ADS: 'Paid Ads',
  WHITELISTING: 'Whitelisting',
  BOTH: 'Organic + Paid Ads',
};

const DELIVERABLE_STATUSES: DeliverableRecord['status'][] = [
  'PENDING',
  'SCRIPTING',
  'SHOOTING',
  'EDITING',
  'DRAFT_SUBMITTED',
  'APPROVED',
  'PUBLISHED',
];

function daysUntil(dateStr: string) {
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function CollaborationsPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { activeWorkspaceId, isDemoMode } = useAuthStore();

  const [view, setView] = useState<'board' | 'list' | 'rights'>('board');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'DONE'>(
    'ALL',
  );
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [showMoreFields, setShowMoreFields] = useState(false);

  const {
    collaborations: demoDeals,
    setCollaborations: setDemoDeals,
    brands: storeBrands,
    setBrands: setStoreBrands,
    usageRights: demoRights,
    setUsageRights: setDemoRights,
    payments: demoPayments,
    setPayments: setDemoPayments,
  } = useWorkspaceDataStore();

  const [createOpen, setCreateOpen] = useState(searchParams.get('new') === '1');
  const [selectedDeal, setSelectedDeal] = useState<CollaborationRecord | null>(
    null,
  );
  const [detailTab, setDetailTab] = useState<
    'overview' | 'deliverables' | 'rights' | 'payments'
  >('overview');
  const [dealPayForm, setDealPayForm] = useState({
    paymentTermsDay: '15',
    dueDate: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
    advanceAmount: '',
    notes: '',
  });

  // Create Deal Form
  const [form, setForm] = useState({
    brandId: searchParams.get('brandId') || '',
    newBrandName: '',
    collabCode: '',
    title: '',
    type: 'PAID' as CollaborationRecord['type'],
    platform: 'INSTAGRAM',
    stage: 'INQUIRY' as CollaborationRecord['stage'],
    offeredAmount: '',
    finalAmount: '',
    startDate: '',
    endDate: '',
    brief: '',
    notes: '',
    // Master Tracker extended fields
    source: 'Instagram DM',
    sourceUrl: '',
    reelsCount: '',
    storiesCount: '',
    otherDeliverables: '',
    scriptRequired: false,
    pitchSentDate: '',
    confirmationDate: '',
    insightsSentDate: '',
    futureCollab: '',
    // Optional Usage Right right inside deal creation
    addUsageRight: false,
    rightType: 'PAID_ADS' as UsageRightRecord['type'],
    usageDays: '30',
    exclusivityDays: '14',
    whitelisting: false,
    renewalFee: '',
  });

  // Add Usage Right Form (inside Deal Detail modal or Rights tab)
  const [rightForm, setRightForm] = useState({
    collaborationId: '',
    type: 'PAID_ADS' as UsageRightRecord['type'],
    startDate: new Date().toISOString().slice(0, 10),
    expiryDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    platforms: 'Instagram, Meta Ads',
    whitelisting: false,
    exclusivityDays: '14',
    renewalFee: '',
  });
  const [addRightModalOpen, setAddRightModalOpen] = useState(false);

  const [newDeliverableTitle, setNewDeliverableTitle] = useState('');

  const { data: apiDeals } = useQuery({
    queryKey: ['collaborations', activeWorkspaceId, isDemoMode],
    queryFn: () =>
      apiFetch<CollaborationRecord[]>(
        `/workspaces/${activeWorkspaceId}/collaborations`,
      ),
    enabled: !isDemoMode && !!activeWorkspaceId,
  });

  const { data: apiBrands } = useQuery({
    queryKey: ['brands', activeWorkspaceId, isDemoMode],
    queryFn: () =>
      apiFetch<BrandRecord[]>(`/workspaces/${activeWorkspaceId}/brands`),
    enabled: !isDemoMode && !!activeWorkspaceId,
  });

  const { data: apiRights } = useQuery({
    queryKey: ['usage-rights', activeWorkspaceId, isDemoMode],
    queryFn: () =>
      apiFetch<UsageRightRecord[]>(
        `/workspaces/${activeWorkspaceId}/usage-rights`,
      ),
    enabled: !isDemoMode && !!activeWorkspaceId,
  });

  const { data: apiPayments } = useQuery({
    queryKey: ['payments', activeWorkspaceId, isDemoMode],
    queryFn: () =>
      apiFetch<PaymentRecord[]>(`/workspaces/${activeWorkspaceId}/payments`),
    enabled: !isDemoMode && !!activeWorkspaceId,
  });

  const deals = isDemoMode ? demoDeals : (apiDeals ?? []);
  const brands = isDemoMode ? storeBrands : (apiBrands ?? []);
  const usageRights = isDemoMode ? demoRights : (apiRights ?? []);
  const payments = isDemoMode ? demoPayments : (apiPayments ?? []);

  // Auto-fill deal form when arriving from AI Brand Brief Extractor
  useEffect(() => {
    const brief = (location.state as any)?.extractedBrief;
    if (!brief) return;

    const matchedBrand = brands.find((b) =>
      brief.brand
        ? b.name.toLowerCase().includes(brief.brand.toLowerCase()) ||
          brief.brand.toLowerCase().includes(b.name.toLowerCase())
        : false,
    );

    const titleText = brief.campaign
      ? `${brief.campaign} — ${brief.deliverables}`
      : brief.deliverables || '';

    setForm((prev) => ({
      ...prev,
      brandId: matchedBrand?.id || prev.brandId || brands[0]?.id || '',
      title: titleText,
      type: brief.dealType || 'PAID',
      finalAmount: brief.numericAmount || prev.finalAmount,
      endDate: brief.publishDateIso || prev.endDate,
      brief: brief.rawBrief || prev.brief,
      addUsageRight: true,
      rightType: brief.rightType || 'ORGANIC',
      usageDays: brief.usageDays || '30',
      exclusivityDays: brief.exclusivityDays || '0',
      whitelisting: Boolean(brief.whitelisting),
    }));
    setShowMoreFields(true);
    setCreateOpen(true);
  }, [location.state, brands.length]);

  const doneDealsCount = deals.filter((d) => d.stage === 'COMPLETED').length;
  const activeDealsCount = deals.length - doneDealsCount;

  const filteredDeals = useMemo(() => {
    return deals.filter((d) => {
      const isDone = d.stage === 'COMPLETED';
      if (statusFilter === 'ACTIVE' && isDone) return false;
      if (statusFilter === 'DONE' && !isDone) return false;
      if (typeFilter !== 'ALL' && d.type !== typeFilter) return false;
      if (
        search &&
        !d.title.toLowerCase().includes(search.toLowerCase()) &&
        !d.brand.name.toLowerCase().includes(search.toLowerCase()) &&
        !(d.collabCode || '').toLowerCase().includes(search.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [deals, statusFilter, typeFilter, search]);

  const totalValue = filteredDeals.reduce(
    (sum, d) => sum + Number(d.finalAmount ?? d.offeredAmount ?? 0),
    0,
  );

  const createDealMutation = useMutation({
    mutationFn: async () => {
      const amt = form.finalAmount ? Number(form.finalAmount) : undefined;
      const offered = form.offeredAmount
        ? Number(form.offeredAmount)
        : undefined;

      // Resolve or auto-create brand inline so the user never has to leave this modal
      let resolvedBrandId = form.brandId || brands[0]?.id || '';
      let resolvedBrandObj = brands.find((b) => b.id === resolvedBrandId);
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
          resolvedBrandObj = createdBrand;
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
          resolvedBrandObj = createdBrand;
        }
      }

      if (!resolvedBrandId) {
        throw new Error('Please select a brand or enter a new brand name.');
      }

      const trackerMeta = {
        source: form.source || undefined,
        sourceUrl: form.sourceUrl.trim() || undefined,
        reelsCount: form.reelsCount ? Number(form.reelsCount) : undefined,
        storiesCount: form.storiesCount ? Number(form.storiesCount) : undefined,
        otherDeliverables: form.otherDeliverables.trim() || undefined,
        scriptRequired: form.scriptRequired,
        pitchSentDate: form.pitchSentDate || undefined,
        confirmationDate: form.confirmationDate || undefined,
        insightsSentDate: form.insightsSentDate || undefined,
        futureCollab: form.futureCollab || undefined,
      };
      const payload = {
        brandId: resolvedBrandId,
        collabCode: form.collabCode.trim() || undefined,
        title: form.title.trim(),
        type: form.type,
        platform: form.platform,
        stage: form.stage,
        offeredAmount: offered,
        finalAmount:
          form.type === 'PAID' || form.type === 'UGC' ? amt : undefined,
        barterValue:
          form.type === 'PR' || form.type === 'BARTER' ? amt : undefined,
        startDate: form.startDate
          ? new Date(form.startDate).toISOString()
          : undefined,
        endDate: form.endDate ? new Date(form.endDate).toISOString() : undefined,
        brief: form.brief || undefined,
        notes: form.notes || undefined,
        trackerMeta,
      };

      const days = Math.max(1, Number(form.usageDays) || 30);
      const startIso = (form.startDate ? new Date(form.startDate) : new Date()).toISOString();
      const expiryIso = new Date(
        new Date(startIso).getTime() + days * 86400000,
      ).toISOString();

      if (isDemoMode) {
        const brandObj =
          resolvedBrandObj ||
          brands.find((b) => b.id === payload.brandId) ||
          brands[0];
        const newId = `col-${Date.now()}`;
        const created: CollaborationRecord = {
          id: newId,
          brandId: brandObj.id,
          collabCode:
            payload.collabCode ||
            `COL${String(deals.length + 1).padStart(3, '0')}`,
          title: payload.title,
          type: payload.type,
          platform: payload.platform,
          stage: payload.stage,
          offeredAmount: payload.offeredAmount,
          finalAmount: payload.finalAmount,
          barterValue: payload.barterValue,
          currency: 'INR',
          startDate: payload.startDate,
          endDate: payload.endDate,
          brief: payload.brief,
          notes: payload.notes,
          trackerMeta: payload.trackerMeta,
          brand: {
            id: brandObj.id,
            name: brandObj.name,
            category: brandObj.category,
            instagramHandle: brandObj.instagramHandle,
          },
          deliverables: [],
        };
        setDemoDeals((prev) => [created, ...prev]);

        // Auto-create linked payment schedule when a paid/UGC amount is entered
        if (payload.finalAmount && payload.finalAmount > 0) {
          setDemoPayments((prev) => [
            {
              id: `pay-${Date.now()}`,
              collaborationId: newId,
              totalAmount: payload.finalAmount!,
              tdsAmount: Math.round(payload.finalAmount! * 0.1),
              gstAmount: 0,
              currency: 'INR',
              paymentTermsDay: 15,
              dueDate:
                payload.endDate ||
                new Date(Date.now() + 15 * 86400000).toISOString(),
              status: 'PENDING',
              collaboration: {
                title: created.title,
                brand: { name: brandObj.name },
              },
              transactions: [],
            },
            ...prev,
          ]);
        }

        if (form.addUsageRight) {
          setDemoRights((prev) => [
            {
              id: `ur-${Date.now()}`,
              collaborationId: newId,
              type: form.rightType,
              startDate: startIso,
              expiryDate: expiryIso,
              platforms: ['Instagram'],
              whitelisting: form.whitelisting,
              exclusivityDays: form.exclusivityDays
                ? Number(form.exclusivityDays)
                : 0,
              renewalFee: form.renewalFee ? Number(form.renewalFee) : undefined,
              collaboration: {
                id: newId,
                title: created.title,
                brand: { name: brandObj.name },
              },
            },
            ...prev,
          ]);
        }
        return;
      }

      const created = await apiFetch<{ id: string }>(
        `/workspaces/${activeWorkspaceId}/collaborations`,
        { method: 'POST', body: JSON.stringify(payload) },
      );

      if (created?.id && payload.finalAmount && payload.finalAmount > 0) {
        await apiFetch(`/workspaces/${activeWorkspaceId}/payments`, {
          method: 'POST',
          body: JSON.stringify({
            collaborationId: created.id,
            totalAmount: payload.finalAmount,
            tdsAmount: 0,
            gstAmount: 0,
            currency: 'INR',
            paymentTermsDay: 15,
            dueDate:
              payload.endDate ||
              new Date(Date.now() + 15 * 86400000).toISOString(),
          }),
        }).catch(() => {});
      }

      if (form.addUsageRight && created?.id) {
        await apiFetch(`/workspaces/${activeWorkspaceId}/usage-rights`, {
          method: 'POST',
          body: JSON.stringify({
            collaborationId: created.id,
            type: form.rightType,
            startDate: startIso,
            expiryDate: expiryIso,
            platforms: ['Instagram'],
            whitelisting: form.whitelisting,
            exclusivityDays: form.exclusivityDays
              ? Number(form.exclusivityDays)
              : 0,
            renewalFee: form.renewalFee ? Number(form.renewalFee) : undefined,
          }),
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['brands'] });
      queryClient.invalidateQueries({ queryKey: ['collaborations'] });
      queryClient.invalidateQueries({ queryKey: ['payments'] });
      queryClient.invalidateQueries({ queryKey: ['usage-rights'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      setCreateOpen(false);
      setShowMoreFields(false);
      setForm({
        brandId: brands[0]?.id || '',
        newBrandName: '',
        collabCode: '',
        title: '',
        type: 'PAID',
        platform: 'INSTAGRAM',
        stage: 'INQUIRY',
        offeredAmount: '',
        finalAmount: '',
        startDate: '',
        endDate: '',
        brief: '',
        notes: '',
        source: 'Instagram DM',
        sourceUrl: '',
        reelsCount: '',
        storiesCount: '',
        otherDeliverables: '',
        scriptRequired: false,
        pitchSentDate: '',
        confirmationDate: '',
        insightsSentDate: '',
        futureCollab: '',
        addUsageRight: false,
        rightType: 'PAID_ADS',
        usageDays: '30',
        exclusivityDays: '14',
        whitelisting: false,
        renewalFee: '',
      });
      if (searchParams.get('new')) {
        searchParams.delete('new');
        searchParams.delete('brandId');
        setSearchParams(searchParams);
      }
    },
  });

  const createUsageRightMutation = useMutation({
    mutationFn: async (targetDealId: string) => {
      const payload = {
        collaborationId: targetDealId,
        type: rightForm.type,
        startDate: new Date(rightForm.startDate).toISOString(),
        expiryDate: new Date(rightForm.expiryDate).toISOString(),
        platforms: rightForm.platforms
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        whitelisting: rightForm.whitelisting,
        exclusivityDays: rightForm.exclusivityDays
          ? Number(rightForm.exclusivityDays)
          : 0,
        renewalFee: rightForm.renewalFee
          ? Number(rightForm.renewalFee)
          : undefined,
      };

      if (isDemoMode) {
        const deal = deals.find((d) => d.id === targetDealId);
        setDemoRights((prev) => [
          {
            id: `ur-${Date.now()}`,
            ...payload,
            collaboration: deal
              ? {
                  id: deal.id,
                  title: deal.title,
                  brand: { name: deal.brand.name },
                }
              : undefined,
          },
          ...prev,
        ]);
        return;
      }

      return apiFetch(`/workspaces/${activeWorkspaceId}/usage-rights`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usage-rights'] });
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      setAddRightModalOpen(false);
      setRightForm({
        collaborationId: '',
        type: 'PAID_ADS',
        startDate: new Date().toISOString().slice(0, 10),
        expiryDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
        platforms: 'Instagram, Meta Ads',
        whitelisting: false,
        exclusivityDays: '14',
        renewalFee: '',
      });
    },
  });

  const updateStage = async (
    deal: CollaborationRecord,
    stage: CollaborationRecord['stage'],
  ) => {
    if (isDemoMode) {
      setDemoDeals((prev) =>
        prev.map((d) => (d.id === deal.id ? { ...d, stage } : d)),
      );
      setSelectedDeal((prev) =>
        prev && prev.id === deal.id ? { ...prev, stage } : prev,
      );
      return;
    }
    await apiFetch(
      `/workspaces/${activeWorkspaceId}/collaborations/${deal.id}`,
      { method: 'PATCH', body: JSON.stringify({ stage }) },
    );
    queryClient.invalidateQueries({ queryKey: ['collaborations'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    setSelectedDeal((prev) =>
      prev && prev.id === deal.id ? { ...prev, stage } : prev,
    );
  };

  const addDeliverable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDeal || !newDeliverableTitle.trim()) return;
    const title = newDeliverableTitle.trim();
    if (isDemoMode) {
      const created: DeliverableRecord = {
        id: `del-${Date.now()}`,
        title,
        type: 'INSTAGRAM_REEL',
        platform: 'INSTAGRAM',
        quantity: 1,
        status: 'PENDING',
      };
      setDemoDeals((prev) =>
        prev.map((d) =>
          d.id === selectedDeal.id
            ? { ...d, deliverables: [...d.deliverables, created] }
            : d,
        ),
      );
      setSelectedDeal((prev) =>
        prev ? { ...prev, deliverables: [...prev.deliverables, created] } : null,
      );
    } else {
      const created = await apiFetch<DeliverableRecord>(
        `/workspaces/${activeWorkspaceId}/collaborations/${selectedDeal.id}/deliverables`,
        {
          method: 'POST',
          body: JSON.stringify({ title, type: 'INSTAGRAM_REEL', quantity: 1 }),
        },
      );
      setSelectedDeal((prev) =>
        prev ? { ...prev, deliverables: [...prev.deliverables, created] } : null,
      );
      queryClient.invalidateQueries({ queryKey: ['collaborations'] });
    }
    setNewDeliverableTitle('');
  };

  const updateDeliverableStatus = async (
    dealId: string,
    deliverableId: string,
    status: DeliverableRecord['status'],
  ) => {
    if (isDemoMode) {
      setDemoDeals((prev) =>
        prev.map((d) =>
          d.id === dealId
            ? {
                ...d,
                deliverables: d.deliverables.map((del) =>
                  del.id === deliverableId ? { ...del, status } : del,
                ),
              }
            : d,
        ),
      );
      setSelectedDeal((prev) =>
        prev
          ? {
              ...prev,
              deliverables: prev.deliverables.map((del) =>
                del.id === deliverableId ? { ...del, status } : del,
              ),
            }
          : null,
      );
      return;
    }

    await apiFetch(
      `/workspaces/${activeWorkspaceId}/collaborations/${dealId}/deliverables/${deliverableId}`,
      { method: 'PATCH', body: JSON.stringify({ status }) },
    );
    queryClient.invalidateQueries({ queryKey: ['collaborations'] });
  };

  const deleteDeal = async (id: string) => {
    if (isDemoMode) {
      setDemoDeals((prev) => prev.filter((d) => d.id !== id));
      setSelectedDeal(null);
      return;
    }
    await apiFetch(`/workspaces/${activeWorkspaceId}/collaborations/${id}`, {
      method: 'DELETE',
    });
    queryClient.invalidateQueries({ queryKey: ['collaborations'] });
    setSelectedDeal(null);
  };

  const dealRights = selectedDeal
    ? usageRights.filter((r) => r.collaborationId === selectedDeal.id)
    : [];
  const dealPayments = selectedDeal
    ? payments.filter((p) => p.collaborationId === selectedDeal.id)
    : [];

  const createDealPaymentTimeline = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDeal) return;
    const total = Number(
      selectedDeal.finalAmount ?? selectedDeal.offeredAmount ?? 0,
    );
    const adv = dealPayForm.advanceAmount
      ? Number(dealPayForm.advanceAmount)
      : 0;
    const payload = {
      collaborationId: selectedDeal.id,
      totalAmount: total,
      tdsAmount: Math.round(total * 0.1),
      paymentTermsDay: Number(dealPayForm.paymentTermsDay) || 15,
      dueDate: new Date(dealPayForm.dueDate).toISOString(),
      advanceAmount: adv > 0 ? adv : undefined,
      notes: dealPayForm.notes || undefined,
    };
    if (isDemoMode) {
      setDemoPayments((prev) => [
        {
          id: `pay-${Date.now()}`,
          collaborationId: selectedDeal.id,
          totalAmount: total,
          tdsAmount: payload.tdsAmount,
          gstAmount: 0,
          currency: 'INR',
          paymentTermsDay: payload.paymentTermsDay,
          dueDate: payload.dueDate,
          status: adv > 0 ? 'PARTIALLY_PAID' : 'PENDING',
          notes: payload.notes,
          collaboration: {
            title: selectedDeal.title,
            brand: { name: selectedDeal.brand.name },
          },
          transactions:
            adv > 0
              ? [
                  {
                    id: `tx-${Date.now()}`,
                    amount: adv,
                    paidAt: new Date().toISOString(),
                    reference: 'ADVANCE',
                  },
                ]
              : [],
        },
        ...prev,
      ]);
    } else {
      await apiFetch(`/workspaces/${activeWorkspaceId}/payments`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      queryClient.invalidateQueries({ queryKey: ['payments'] });
    }
    setDealPayForm({
      paymentTermsDay: '15',
      dueDate: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
      advanceAmount: '',
      notes: '',
    });
  };

  return (
    <div className="space-y-6">
      {/* Simple Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
            Brand Deals & Usage Rights
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {filteredDeals.length} deals · {formatINR(totalValue)} total ·{' '}
            {usageRights.length} usage rights tracked
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="hidden md:inline-flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              onClick={() => setView('board')}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
                view === 'board'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-600 hover:text-slate-900',
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Board
            </button>
            <button
              onClick={() => setView('list')}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
                view === 'list'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-600 hover:text-slate-900',
              )}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              onClick={() => setView('rights')}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
                view === 'rights'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-600 hover:text-slate-900',
              )}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Usage Rights ({usageRights.length})
            </button>
          </div>
          {view === 'rights' ? (
            <Button
              size="sm"
              onClick={() => {
                setRightForm((f) => ({
                  ...f,
                  collaborationId: deals[0]?.id || '',
                }));
                setAddRightModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Add Usage Right
            </Button>
          ) : (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              New Deal
            </Button>
          )}
        </div>
      </div>

      {/* Mobile Clean Dropdown Controls */}
      <div className="space-y-2.5 md:hidden">
        <div className="grid grid-cols-2 gap-2.5">
          <select
            aria-label="View"
            value={view}
            onChange={(e) => setView(e.target.value as typeof view)}
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800"
          >
            <option value="board">View: Board</option>
            <option value="list">View: List</option>
            <option value="rights">Usage Rights ({usageRights.length})</option>
          </select>

          {view !== 'rights' ? (
            <select
              aria-label="Status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'DONE')
              }
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800"
            >
              <option value="ALL">All ({deals.length})</option>
              <option value="ACTIVE">Active ({activeDealsCount})</option>
              <option value="DONE">✓ Done ({doneDealsCount})</option>
            </select>
          ) : (
            <div />
          )}
        </div>

        {view !== 'rights' && (
          <div className="grid grid-cols-5 gap-2.5">
            <div className="relative col-span-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search deals..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm focus:border-violet-500 focus:outline-none"
              />
            </div>
            <select
              aria-label="Deal Type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="col-span-2 h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-sm font-semibold text-slate-800"
            >
              <option value="ALL">All Types</option>
              <option value="PAID">Paid</option>
              <option value="UGC">UGC</option>
              <option value="PR">PR</option>
              <option value="BARTER">Barter</option>
            </select>
          </div>
        )}
      </div>

      {/* Desktop Filters (shown on Board & List) */}
      {view !== 'rights' && (
        <div className="hidden md:block space-y-3">
          {/* Clear All / Active / Done Filter Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
              {(
                [
                  { id: 'ALL', label: `All (${deals.length})` },
                  { id: 'ACTIVE', label: `Active (${activeDealsCount})` },
                  { id: 'DONE', label: `✓ Done (${doneDealsCount})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  onClick={() => setStatusFilter(f.id)}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
                    statusFilter === f.id
                      ? f.id === 'DONE'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-violet-600 text-white'
                      : 'text-slate-600 hover:text-slate-900',
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'PAID', 'UGC', 'PR', 'BARTER'] as const).map((t) => (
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
                  {t === 'ALL' ? 'All Types' : t}
                </button>
              ))}
            </div>
          </div>

          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search brand or deal..."
              className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm focus:border-violet-500 focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* 4-COLUMN ZERO-SCROLL BOARD */}
      {view === 'board' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {SIMPLE_COLUMNS.map((col) => {
            const colDeals = filteredDeals.filter((d) =>
              col.stages.includes(d.stage),
            );
            return (
              <div
                key={col.id}
                className="rounded-2xl border border-slate-200/80 bg-slate-100/60 p-3 flex flex-col min-h-[260px]"
              >
                <div className="flex items-center justify-between px-1 pb-3">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${col.dot}`} />
                    <span className="text-sm font-bold text-slate-800">
                      {col.label}
                    </span>
                  </div>
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-600 border border-slate-200">
                    {colDeals.length}
                  </span>
                </div>

                <div className="space-y-2.5 flex-1">
                  {colDeals.map((deal) => {
                    const amount = Number(
                      deal.finalAmount ?? deal.offeredAmount ?? 0,
                    );
                    const right = usageRights.find(
                      (r) => r.collaborationId === deal.id,
                    );
                    const daysLeft = right ? daysUntil(right.expiryDate) : null;
                    return (
                      <Card
                        key={deal.id}
                        onClick={() => {
                          setDetailTab('overview');
                          setSelectedDeal(deal);
                        }}
                        className="p-4 hover:border-violet-300 hover:shadow-md transition cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {deal.collabCode && (
                              <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600">
                                {deal.collabCode}
                              </span>
                            )}
                            <span className="text-xs font-bold text-violet-700 truncate">
                              {deal.brand.name}
                            </span>
                          </div>
                          <Badge
                            variant={TYPE_VARIANTS[deal.type]}
                            className="text-[10px]"
                          >
                            {deal.type}
                          </Badge>
                        </div>

                        <div className="text-sm font-semibold text-slate-900 leading-snug">
                          {deal.title}
                        </div>

                        <div className="mt-2 font-display text-base font-extrabold text-slate-900">
                          {amount > 0
                            ? formatINR(amount, deal.currency)
                            : deal.barterValue
                              ? `Barter ${formatINR(deal.barterValue)}`
                              : 'Rate TBD'}
                        </div>

                        {/* Usage Rights Pill right on the card */}
                        {right && (
                          <div
                            className={cn(
                              'mt-2 inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-semibold',
                              daysLeft !== null && daysLeft <= 7
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-indigo-50 text-indigo-700 border border-indigo-200/70',
                            )}
                          >
                            <ShieldCheck className="h-3 w-3" />
                            <span>
                              {RIGHT_LABELS[right.type]}
                              {daysLeft !== null
                                ? daysLeft <= 0
                                  ? ' · Expired'
                                  : ` · ${daysLeft}d left`
                                : ''}
                            </span>
                          </div>
                        )}

                        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            {formatShortDate(deal.endDate || deal.startDate)}
                          </span>
                          {col.nextStage ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                updateStage(deal, col.nextStage!);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-violet-50 px-2.5 py-1 text-[11px] font-semibold text-violet-700 hover:bg-violet-100 cursor-pointer"
                            >
                              Move Next <ArrowRight className="h-3 w-3" />
                            </button>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Done
                            </span>
                          )}
                        </div>
                      </Card>
                    );
                  })}

                  {colDeals.length === 0 && (
                    <div className="rounded-xl border border-dashed border-slate-300/80 py-8 text-center text-xs text-slate-400">
                      Nothing here yet
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SIMPLE LIST VIEW */}
      {view === 'list' && (
        <Card className="divide-y divide-slate-100 overflow-hidden">
          {filteredDeals.map((deal) => {
            const right = usageRights.find((r) => r.collaborationId === deal.id);
            return (
              <div
                key={deal.id}
                onClick={() => {
                  setDetailTab('overview');
                  setSelectedDeal(deal);
                }}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-slate-50 cursor-pointer"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    {deal.collabCode && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600">
                        {deal.collabCode}
                      </span>
                    )}
                    <span className="text-xs font-bold text-violet-700">
                      {deal.brand.name}
                    </span>
                    <Badge variant={TYPE_VARIANTS[deal.type]}>{deal.type}</Badge>
                    {right && (
                      <Badge variant="sky">
                        <ShieldCheck className="h-3 w-3" />
                        {RIGHT_LABELS[right.type]}
                      </Badge>
                    )}
                  </div>
                  <div className="mt-1 text-sm font-semibold text-slate-900">
                    {deal.title}
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="font-display text-base font-extrabold text-slate-900">
                    {formatINR(deal.finalAmount ?? deal.offeredAmount ?? 0)}
                  </span>
                  <Badge variant="slate">{deal.stage.replace('_', ' ')}</Badge>
                </div>
              </div>
            );
          })}
        </Card>
      )}

      {/* DEDICATED USAGE RIGHTS TRACKER VIEW */}
      {view === 'rights' && (
        <div className="space-y-4">
          {usageRights.length === 0 ? (
            <Card className="p-10 text-center">
              <ShieldCheck className="mx-auto h-9 w-9 text-violet-400" />
              <p className="mt-2 text-sm font-semibold text-slate-800">
                No usage rights tracked yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Track organic reposts, paid ads, whitelisting, and exclusivity — Creator Desk auto-reminds you 7 days & 1 day before expiry so you can pitch renewals.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {usageRights.map((r) => {
                const left = daysUntil(r.expiryDate);
                const expiringSoon = left <= 7;
                return (
                  <Card
                    key={r.id}
                    className={cn(
                      'p-5 space-y-3',
                      expiringSoon && 'border-rose-200 bg-rose-50/20',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="violet">{RIGHT_LABELS[r.type]}</Badge>
                          {r.whitelisting && (
                            <Badge variant="sky">Whitelisting</Badge>
                          )}
                          <Badge variant={expiringSoon ? 'rose' : 'emerald'}>
                            <Clock className="h-3 w-3" />
                            {left <= 0 ? 'Expired' : `${left} days left`}
                          </Badge>
                        </div>
                        <h3 className="mt-2 font-display text-base font-bold text-slate-900">
                          {r.brandName || r.collaboration?.brand.name || 'Brand'} ·{' '}
                          {r.collaborationTitle || r.collaboration?.title || 'Campaign'}
                        </h3>
                      </div>
                      {r.renewalFee ? (
                        <div className="text-right shrink-0">
                          <div className="text-[10px] uppercase font-semibold text-slate-400">
                            Renewal Fee
                          </div>
                          <div className="font-display text-base font-extrabold text-emerald-700">
                            {formatINR(r.renewalFee)}
                          </div>
                        </div>
                      ) : null}
                    </div>

                    <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                      <div>
                        Valid:{' '}
                        <strong className="text-slate-800">
                          {formatShortDate(r.startDate)} →{' '}
                          {formatShortDate(r.expiryDate)}
                        </strong>
                      </div>
                      <div>
                        Exclusivity:{' '}
                        <strong className="text-slate-800">
                          {r.exclusivityDays ? `${r.exclusivityDays} days` : 'None'}
                        </strong>
                      </div>
                      <div className="col-span-2">
                        Platforms:{' '}
                        <strong className="text-slate-800">
                          {(r.platforms || []).join(', ') || 'Instagram'}
                        </strong>
                      </div>
                    </div>

                    {r.competitorRestrictions && (
                      <p className="text-xs text-slate-500">
                        {r.competitorRestrictions}
                      </p>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Clean 3-Tab Deal Detail Modal (Overview | Deliverables | Usage Rights) */}
      <Modal
        open={!!selectedDeal}
        onClose={() => setSelectedDeal(null)}
        title={selectedDeal?.title || 'Deal Details'}
        subtitle={
          selectedDeal
            ? `${selectedDeal.brand.name} · ${selectedDeal.type} · ${selectedDeal.platform}`
            : undefined
        }
        maxWidth="max-w-2xl"
      >
        {selectedDeal && (
          <div className="space-y-5">
            {/* Clean Tab Switcher */}
            <div className="flex items-center gap-1.5 border-b border-slate-100 pb-3">
              {(
                [
                  { id: 'overview', label: 'Overview' },
                  {
                    id: 'deliverables',
                    label: `Deliverables (${selectedDeal.deliverables.length})`,
                  },
                  {
                    id: 'rights',
                    label: `Usage Rights (${dealRights.length})`,
                  },
                  {
                    id: 'payments',
                    label: `Payment Timeline (${dealPayments.length})`,
                  },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  onClick={() => setDetailTab(t.id)}
                  className={cn(
                    'rounded-xl px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer',
                    detailTab === t.id
                      ? 'bg-violet-600 text-white'
                      : 'text-slate-600 hover:bg-slate-100',
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* OVERVIEW TAB */}
            {detailTab === 'overview' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl bg-slate-50 p-4">
                  <div>
                    <div className="text-xs text-slate-500">Agreed Value</div>
                    <div className="font-display text-xl font-extrabold text-slate-900">
                      {formatINR(
                        selectedDeal.finalAmount ??
                          selectedDeal.offeredAmount ??
                          0,
                      )}
                    </div>
                    {selectedDeal.barterValue ? (
                      <div className="text-[11px] text-amber-600">
                        + Barter {formatINR(selectedDeal.barterValue)}
                      </div>
                    ) : null}
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Dates</div>
                    <div className="mt-1 text-xs font-semibold text-slate-800">
                      {formatShortDate(selectedDeal.startDate)} →{' '}
                      {formatShortDate(selectedDeal.endDate)}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Stage
                    </label>
                    <select
                      value={selectedDeal.stage}
                      onChange={(e) =>
                        updateStage(
                          selectedDeal,
                          e.target.value as CollaborationRecord['stage'],
                        )
                      }
                      className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900"
                    >
                      <option value="INQUIRY">Talking (Enquiry)</option>
                      <option value="NEGOTIATION">Talking (Negotiating)</option>
                      <option value="IN_PROGRESS">Working On It</option>
                      <option value="DRAFT_SUBMITTED">Draft Sent</option>
                      <option value="PAYMENT_PENDING">Waiting for Money</option>
                      <option value="COMPLETED">Done & Paid</option>
                    </select>
                  </div>
                </div>

                {selectedDeal.brief && (
                  <div className="rounded-xl border border-slate-100 p-3.5 text-xs text-slate-700 leading-relaxed">
                    <div className="font-bold text-slate-900 mb-1">
                      Campaign Brief
                    </div>
                    {selectedDeal.brief}
                  </div>
                )}

                {selectedDeal.notes && (
                  <div className="rounded-xl border border-slate-100 p-3.5 text-xs text-slate-700 leading-relaxed">
                    <div className="font-bold text-slate-900 mb-1">
                      Negotiation & Payment Notes
                    </div>
                    {selectedDeal.notes}
                  </div>
                )}

                {(selectedDeal.collabCode || selectedDeal.trackerMeta) && (
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">
                        Master Tracker Details
                      </span>
                      {selectedDeal.collabCode && (
                        <span className="rounded bg-violet-100 px-2 py-0.5 font-mono text-[11px] font-bold text-violet-700">
                          {selectedDeal.collabCode}
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] text-slate-600">
                      {selectedDeal.trackerMeta?.source && (
                        <div>
                          Source:{' '}
                          <strong className="text-slate-800">
                            {selectedDeal.trackerMeta.source}
                          </strong>
                        </div>
                      )}
                      {selectedDeal.trackerMeta?.reelsCount != null && (
                        <div>
                          Reels:{' '}
                          <strong className="text-slate-800">
                            {selectedDeal.trackerMeta.reelsCount}
                          </strong>
                        </div>
                      )}
                      {selectedDeal.trackerMeta?.storiesCount != null && (
                        <div>
                          Stories:{' '}
                          <strong className="text-slate-800">
                            {selectedDeal.trackerMeta.storiesCount}
                          </strong>
                        </div>
                      )}
                      {selectedDeal.trackerMeta?.scriptRequired && (
                        <div>
                          Script:{' '}
                          <strong className="text-slate-800">Required</strong>
                        </div>
                      )}
                      {selectedDeal.trackerMeta?.pitchSentDate && (
                        <div>
                          Pitch Sent:{' '}
                          <strong className="text-slate-800">
                            {formatShortDate(selectedDeal.trackerMeta.pitchSentDate)}
                          </strong>
                        </div>
                      )}
                      {selectedDeal.trackerMeta?.confirmationDate && (
                        <div>
                          Confirmed:{' '}
                          <strong className="text-slate-800">
                            {formatShortDate(selectedDeal.trackerMeta.confirmationDate)}
                          </strong>
                        </div>
                      )}
                      {selectedDeal.trackerMeta?.insightsSentDate && (
                        <div>
                          Insights Sent:{' '}
                          <strong className="text-slate-800">
                            {formatShortDate(selectedDeal.trackerMeta.insightsSentDate)}
                          </strong>
                        </div>
                      )}
                      {selectedDeal.trackerMeta?.futureCollab && (
                        <div>
                          Future Collab:{' '}
                          <strong className="text-slate-800">
                            {selectedDeal.trackerMeta.futureCollab}
                          </strong>
                        </div>
                      )}
                    </div>
                    {selectedDeal.trackerMeta?.sourceUrl && (
                      <div className="text-[11px] text-slate-600 truncate">
                        Form / Link:{' '}
                        <a
                          href={selectedDeal.trackerMeta.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-semibold text-violet-600 hover:underline"
                        >
                          {selectedDeal.trackerMeta.sourceUrl}
                        </a>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* DELIVERABLES TAB */}
            {detailTab === 'deliverables' && (
              <div className="space-y-3">
                {selectedDeal.deliverables.map((del) => (
                  <div
                    key={del.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-800">
                      <CheckCircle2
                        className={cn(
                          'h-4 w-4',
                          del.status === 'PUBLISHED' || del.status === 'APPROVED'
                            ? 'text-emerald-500'
                            : 'text-slate-300',
                        )}
                      />
                      <span>{del.title}</span>
                    </div>
                    <select
                      value={del.status}
                      onChange={(e) =>
                        updateDeliverableStatus(
                          selectedDeal.id,
                          del.id,
                          e.target.value as DeliverableRecord['status'],
                        )
                      }
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700"
                    >
                      {DELIVERABLE_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st.replace('_', ' ')}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}

                <form onSubmit={addDeliverable} className="flex gap-2 pt-1">
                  <input
                    value={newDeliverableTitle}
                    onChange={(e) => setNewDeliverableTitle(e.target.value)}
                    placeholder="Enter deliverable (e.g. 1 Reel + 2 Stories)"
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                  <Button size="sm" variant="secondary" type="submit">
                    Add
                  </Button>
                </form>
              </div>
            )}

            {/* USAGE RIGHTS & TERMS TAB */}
            {detailTab === 'rights' && (
              <div className="space-y-4">
                {dealRights.map((r) => {
                  const left = daysUntil(r.expiryDate);
                  return (
                    <div
                      key={r.id}
                      className="rounded-xl border border-violet-200/80 bg-violet-50/30 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge variant="violet">{RIGHT_LABELS[r.type]}</Badge>
                          {r.whitelisting && (
                            <Badge variant="sky">Whitelisting</Badge>
                          )}
                        </div>
                        <Badge variant={left <= 7 ? 'rose' : 'emerald'}>
                          {left <= 0 ? 'Expired' : `${left} days left`}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs text-slate-700 pt-1">
                        <div>
                          Valid:{' '}
                          <strong>
                            {formatShortDate(r.startDate)} →{' '}
                            {formatShortDate(r.expiryDate)}
                          </strong>
                        </div>
                        <div>
                          Exclusivity:{' '}
                          <strong>
                            {r.exclusivityDays
                              ? `${r.exclusivityDays} days`
                              : 'None'}
                          </strong>
                        </div>
                        <div>
                          Platforms:{' '}
                          <strong>{(r.platforms || []).join(', ')}</strong>
                        </div>
                        <div>
                          Renewal Fee:{' '}
                          <strong>
                            {r.renewalFee ? formatINR(r.renewalFee) : '—'}
                          </strong>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Quick Add Usage Right inside this deal */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    createUsageRightMutation.mutate(selectedDeal.id);
                  }}
                  className="rounded-xl border border-dashed border-slate-300 p-4 space-y-3"
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <ShieldCheck className="h-4 w-4 text-violet-600" />
                    Add Usage Rights & Exclusivity (auto-sets 7d & 1d expiry alerts)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                        Rights Type
                      </label>
                      <select
                        value={rightForm.type}
                        onChange={(e) =>
                          setRightForm({
                            ...rightForm,
                            type: e.target.value as UsageRightRecord['type'],
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                      >
                        <option value="ORGANIC">Organic Repost</option>
                        <option value="PAID_ADS">Paid Ads</option>
                        <option value="WHITELISTING">Whitelisting</option>
                        <option value="BOTH">Organic + Paid Ads</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                        Start Date
                      </label>
                      <input
                        type="date"
                        required
                        value={rightForm.startDate}
                        onChange={(e) =>
                          setRightForm({
                            ...rightForm,
                            startDate: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                        Expiry Date
                      </label>
                      <input
                        type="date"
                        required
                        value={rightForm.expiryDate}
                        onChange={(e) =>
                          setRightForm({
                            ...rightForm,
                            expiryDate: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                        Exclusivity (days)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={rightForm.exclusivityDays}
                        onChange={(e) =>
                          setRightForm({
                            ...rightForm,
                            exclusivityDays: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                        Renewal Fee (₹)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={rightForm.renewalFee}
                        onChange={(e) =>
                          setRightForm({
                            ...rightForm,
                            renewalFee: e.target.value,
                          })
                        }
                        placeholder="Enter renewal fee"
                        className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                      />
                    </div>
                    <div className="flex items-end pb-1">
                      <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={rightForm.whitelisting}
                          onChange={(e) =>
                            setRightForm({
                              ...rightForm,
                              whitelisting: e.target.checked,
                            })
                          }
                        />
                        Whitelisting
                      </label>
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <Button size="sm" type="submit">
                      Save Usage Right
                    </Button>
                  </div>
                </form>
              </div>
            )}

            {/* PAYMENT TIMELINE TAB */}
            {detailTab === 'payments' && (
              <div className="space-y-4">
                {dealPayments.map((p) => {
                  const net = Math.max(
                    0,
                    Number(p.totalAmount) - Number(p.tdsAmount || 0),
                  );
                  const rec = p.transactions.reduce(
                    (s, t) => s + Number(t.amount),
                    0,
                  );
                  const balance = Math.max(0, net - rec);
                  const pct =
                    net > 0 ? Math.min(100, Math.round((rec / net) * 100)) : 0;
                  const dueDays = p.dueDate ? daysUntil(p.dueDate) : null;
                  return (
                    <div
                      key={p.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge variant={balance === 0 ? 'emerald' : 'amber'}>
                            {p.status.replace('_', ' ')}
                          </Badge>
                          {p.paymentTermsDay ? (
                            <Badge variant="slate">Net-{p.paymentTermsDay}</Badge>
                          ) : null}
                        </div>
                        {dueDays !== null && balance > 0 && (
                          <span
                            className={cn(
                              'text-xs font-bold',
                              dueDays < 0 ? 'text-rose-600' : 'text-amber-700',
                            )}
                          >
                            {dueDays < 0
                              ? `${Math.abs(dueDays)}d overdue`
                              : `Due in ${dueDays}d`}
                          </span>
                        )}
                      </div>

                      <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className={cn(
                            'h-full rounded-full',
                            pct >= 100 ? 'bg-emerald-500' : 'bg-violet-600',
                          )}
                          style={{ width: `${Math.max(pct, rec > 0 ? 8 : 0)}%` }}
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <div className="text-slate-400">Net Payable</div>
                          <div className="font-bold text-slate-900">
                            {formatINR(net)}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400">Received</div>
                          <div className="font-bold text-emerald-700">
                            {formatINR(rec)}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400">Due Date</div>
                          <div className="font-bold text-slate-900">
                            {formatShortDate(p.dueDate)}
                          </div>
                        </div>
                      </div>

                      {p.transactions.length > 0 && (
                        <div className="border-t border-slate-200/80 pt-2 space-y-1 text-[11px] text-slate-600">
                          {p.transactions.map((tx) => (
                            <div key={tx.id} className="flex justify-between">
                              <span>
                                Paid {formatShortDate(tx.paidAt)} (
                                {tx.reference || 'Transfer'})
                              </span>
                              <strong className="text-emerald-700">
                                +{formatINR(tx.amount)}
                              </strong>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}

                {dealPayments.length === 0 && (
                  <form
                    onSubmit={createDealPaymentTimeline}
                    className="rounded-xl border border-dashed border-slate-300 p-4 space-y-3"
                  >
                    <div className="text-xs font-bold text-slate-800">
                      Set Payment Timeline for this Deal
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                          Terms
                        </label>
                        <select
                          value={dealPayForm.paymentTermsDay}
                          onChange={(e) =>
                            setDealPayForm({
                              ...dealPayForm,
                              paymentTermsDay: e.target.value,
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                        >
                          <option value="7">Net-7</option>
                          <option value="15">Net-15</option>
                          <option value="30">Net-30</option>
                          <option value="45">Net-45</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                          Final Due Date
                        </label>
                        <input
                          type="date"
                          required
                          value={dealPayForm.dueDate}
                          onChange={(e) =>
                            setDealPayForm({
                              ...dealPayForm,
                              dueDate: e.target.value,
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                          Advance Paid (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={dealPayForm.advanceAmount}
                          onChange={(e) =>
                            setDealPayForm({
                              ...dealPayForm,
                              advanceAmount: e.target.value,
                            })
                          }
                          placeholder="Enter advance amount"
                          className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <Button size="sm" type="submit">
                        Save Payment Timeline
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <Button
                variant="ghost"
                size="sm"
                className="text-rose-600 hover:bg-rose-50"
                onClick={() => deleteDeal(selectedDeal.id)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Deal
              </Button>
              <Button size="sm" onClick={() => setSelectedDeal(null)}>
                Done
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Standalone Add Usage Right Modal (from Rights Tab) */}
      <Modal
        open={addRightModalOpen}
        onClose={() => setAddRightModalOpen(false)}
        title="Add Usage Rights & Exclusivity"
        subtitle="Automatically schedules 7-day and 1-day expiry reminders."
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createUsageRightMutation.mutate(
              rightForm.collaborationId || deals[0]?.id,
            );
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Brand Deal
            </label>
            <select
              value={rightForm.collaborationId || deals[0]?.id || ''}
              onChange={(e) =>
                setRightForm({ ...rightForm, collaborationId: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            >
              {deals.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.brand.name} — {d.title}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Rights Type
              </label>
              <select
                value={rightForm.type}
                onChange={(e) =>
                  setRightForm({
                    ...rightForm,
                    type: e.target.value as UsageRightRecord['type'],
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="ORGANIC">Organic Repost</option>
                <option value="PAID_ADS">Paid Ads</option>
                <option value="WHITELISTING">Whitelisting</option>
                <option value="BOTH">Organic + Paid Ads</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Exclusivity (days)
              </label>
              <input
                type="number"
                min={0}
                value={rightForm.exclusivityDays}
                onChange={(e) =>
                  setRightForm({
                    ...rightForm,
                    exclusivityDays: e.target.value,
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Start Date
              </label>
              <input
                type="date"
                required
                value={rightForm.startDate}
                onChange={(e) =>
                  setRightForm({ ...rightForm, startDate: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Expiry Date
              </label>
              <input
                type="date"
                required
                value={rightForm.expiryDate}
                onChange={(e) =>
                  setRightForm({ ...rightForm, expiryDate: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Renewal Fee (₹)
            </label>
            <input
              type="number"
              min={0}
              value={rightForm.renewalFee}
              onChange={(e) =>
                setRightForm({ ...rightForm, renewalFee: e.target.value })
              }
              placeholder="Enter renewal fee"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={rightForm.whitelisting}
              onChange={(e) =>
                setRightForm({ ...rightForm, whitelisting: e.target.checked })
              }
            />
            Includes Whitelisting / Spark Ads access
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setAddRightModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Save Usage Right</Button>
          </div>
        </form>
      </Modal>

      {/* Fast New Deal Modal with Expandable Usage Rights & Details */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add a Brand Deal"
        subtitle="Fast essentials up top — expand below for dates, usage rights & brief."
        maxWidth="max-w-md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createDealMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Brand
            </label>
            {brands.length > 0 && !form.newBrandName ? (
              <div className="space-y-2">
                <select
                  value={form.brandId || brands[0]?.id || ''}
                  onChange={(e) => setForm({ ...form, brandId: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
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
                  placeholder="Or type a new brand name to add it instantly"
                  className="w-full rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-3.5 py-2 text-xs focus:border-violet-500 focus:bg-white focus:outline-none"
                />
              </div>
            ) : (
              <div className="space-y-1.5">
                <input
                  required
                  value={form.newBrandName}
                  onChange={(e) =>
                    setForm({ ...form, newBrandName: e.target.value })
                  }
                  placeholder="Enter brand name (e.g. Nykaa, Dot & Key)"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
                />
                {brands.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, newBrandName: '' })}
                    className="text-[11px] font-semibold text-violet-600 hover:underline cursor-pointer"
                  >
                    ← Pick from saved brands
                  </button>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Deliverables
            </label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Enter deliverables (e.g. 1 Reel + 2 Stories)"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Type
              </label>
              <select
                value={form.type}
                onChange={(e) =>
                  setForm({
                    ...form,
                    type: e.target.value as CollaborationRecord['type'],
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              >
                <option value="PAID">Paid</option>
                <option value="UGC">UGC</option>
                <option value="PR">PR</option>
                <option value="BARTER">Barter</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Amount (₹)
              </label>
              <input
                type="number"
                min={0}
                value={form.finalAmount}
                onChange={(e) =>
                  setForm({ ...form, finalAmount: e.target.value })
                }
                placeholder="Enter deal amount"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowMoreFields((v) => !v)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-700 cursor-pointer"
          >
            {showMoreFields ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
            Add usage rights, exclusivity, dates & brief (optional)
          </button>

          {showMoreFields && (
            <div className="space-y-3 rounded-xl bg-slate-50 p-3.5 border border-slate-200/70">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.addUsageRight}
                  onChange={(e) =>
                    setForm({ ...form, addUsageRight: e.target.checked })
                  }
                />
                Include Usage Rights & Exclusivity
              </label>

              {form.addUsageRight && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                      Usage Type
                    </label>
                    <select
                      value={form.rightType}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          rightType: e.target.value as UsageRightRecord['type'],
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                    >
                      <option value="ORGANIC">Organic Repost</option>
                      <option value="PAID_ADS">Paid Ads</option>
                      <option value="WHITELISTING">Whitelisting</option>
                      <option value="BOTH">Organic + Paid Ads</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                      Duration (days)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={form.usageDays}
                      onChange={(e) =>
                        setForm({ ...form, usageDays: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                      Exclusivity (days)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.exclusivityDays}
                      onChange={(e) =>
                        setForm({ ...form, exclusivityDays: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                      Renewal Fee (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={form.renewalFee}
                      onChange={(e) =>
                        setForm({ ...form, renewalFee: e.target.value })
                      }
                      placeholder="Enter renewal fee"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                    />
                  </div>
                  <label className="col-span-2 flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.whitelisting}
                      onChange={(e) =>
                        setForm({ ...form, whitelisting: e.target.checked })
                      }
                    />
                    Whitelisting / Spark Ads included
                  </label>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Collab ID (auto if blank)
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
                    Source / How Found
                  </label>
                  <select
                    value={form.source}
                    onChange={(e) =>
                      setForm({ ...form, source: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                  >
                    <option value="Instagram DM">Instagram DM</option>
                    <option value="Email">Email</option>
                    <option value="Brand Form">Brand Form</option>
                    <option value="PR Agency">PR Agency</option>
                    <option value="Inbound">Inbound</option>
                    <option value="WhatsApp">WhatsApp</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    No. of Reels
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.reelsCount}
                    onChange={(e) =>
                      setForm({ ...form, reelsCount: e.target.value })
                    }
                    placeholder="Enter count"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    No. of Stories
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.storiesCount}
                    onChange={(e) =>
                      setForm({ ...form, storiesCount: e.target.value })
                    }
                    placeholder="Enter count"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Pitch Sent Date
                  </label>
                  <input
                    type="date"
                    value={form.pitchSentDate}
                    onChange={(e) =>
                      setForm({ ...form, pitchSentDate: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Target Publish Date
                  </label>
                  <input
                    type="date"
                    value={form.endDate}
                    onChange={(e) =>
                      setForm({ ...form, endDate: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Source Link / Form URL
                  </label>
                  <input
                    value={form.sourceUrl}
                    onChange={(e) =>
                      setForm({ ...form, sourceUrl: e.target.value })
                    }
                    placeholder="Enter form or brief URL"
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Future Collab?
                  </label>
                  <select
                    value={form.futureCollab}
                    onChange={(e) =>
                      setForm({ ...form, futureCollab: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                  >
                    <option value="">Not decided</option>
                    <option value="Yes">Yes</option>
                    <option value="Maybe">Maybe</option>
                    <option value="No">No</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.scriptRequired}
                  onChange={(e) =>
                    setForm({ ...form, scriptRequired: e.target.checked })
                  }
                />
                Script approval required before shooting
              </label>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Brief / Notes
                </label>
                <textarea
                  rows={2}
                  value={form.brief}
                  onChange={(e) => setForm({ ...form, brief: e.target.value })}
                  placeholder="Enter campaign brief, talking points, or terms"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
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
            <Button type="submit" disabled={createDealMutation.isPending}>
              {createDealMutation.isPending ? 'Saving...' : 'Save Deal'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
