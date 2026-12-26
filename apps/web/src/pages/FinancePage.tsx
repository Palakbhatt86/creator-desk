import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  IndianRupee,
  Wallet,
  AlertCircle,
  Receipt,
  Plus,
  CheckCircle2,
  Printer,
  ArrowDownLeft,
  Copy,
  Check,
  ExternalLink,
  Trash2,
  Tag,
  TrendingDown,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useWorkspaceDataStore } from '@/store/workspaceDataStore';
import { computeFinanceSummary, computePaymentTotals } from '@/lib/calculations';
import { apiFetch } from '@/lib/api';
import { cn, formatDate, formatINR, formatShortDate } from '@/lib/utils';
import { Badge, Button, Card, Modal } from '@/components/ui/primitives';
import {
  type CollaborationRecord,
  type InvoiceRecord,
  type PaymentRecord,
  type ProductRecord,
} from '@/data/demoData';

const PAY_STATUS_VARIANT: Record<
  PaymentRecord['status'],
  'emerald' | 'amber' | 'rose' | 'sky' | 'slate'
> = {
  PAID: 'emerald',
  PARTIALLY_PAID: 'sky',
  PENDING: 'amber',
  INVOICE_SENT: 'amber',
  OVERDUE: 'rose',
  NOT_INVOICED: 'slate',
};

const INV_STATUS_VARIANT: Record<
  InvoiceRecord['status'],
  'emerald' | 'amber' | 'rose' | 'sky' | 'slate'
> = {
  PAID: 'emerald',
  PARTIALLY_PAID: 'sky',
  SENT: 'amber',
  OVERDUE: 'rose',
  DRAFT: 'slate',
  CANCELLED: 'slate',
};

export function FinancePage({
  defaultTab = 'payments',
}: {
  defaultTab?: 'payments' | 'invoices';
}) {
  const queryClient = useQueryClient();
  const { activeWorkspaceId, isDemoMode, workspaces, user } = useAuthStore();
  const activeWs = workspaces.find((w) => w.id === activeWorkspaceId);

  const {
    payments: storePayments,
    setPayments: setDemoPayments,
    invoices: storeInvoices,
    setInvoices: setDemoInvoices,
    expenses,
    setExpenses,
    affiliates,
    setAffiliates,
    collaborations: storeDeals,
    products: storeProducts,
  } = useWorkspaceDataStore();

  const [tab, setTab] = useState<
    'timeline' | 'payments' | 'invoices' | 'expenses' | 'affiliate'
  >(defaultTab === 'invoices' ? 'invoices' : 'timeline');
  const [payFilter, setPayFilter] = useState<'ALL' | 'PENDING' | 'PAID'>('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [expForm, setExpForm] = useState({
    title: '',
    category: 'Props & Gear',
    amount: '',
  });
  const [affForm, setAffForm] = useState({
    platform: '',
    code: '',
    link: '',
    commission: '',
  });

  const [recordTxPayment, setRecordTxPayment] = useState<PaymentRecord | null>(
    null,
  );
  const [txForm, setTxForm] = useState({
    amount: '',
    method: 'UPI',
    reference: '',
  });

  const [newPaymentOpen, setNewPaymentOpen] = useState(false);
  const [payForm, setPayForm] = useState({
    collaborationId: storeDeals[0]?.id || '',
    totalAmount: '',
    tdsAmount: '',
    dueDate: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
    advanceAmount: '',
    notes: '',
  });

  const [newInvoiceOpen, setNewInvoiceOpen] = useState(false);
  const [invForm, setInvForm] = useState({
    collaborationId: storeDeals[0]?.id || '',
    description: '1x Sponsored Instagram Reel + Stories',
    unitPrice: '',
    tdsAmount: '',
    taxAmount: '0',
    dueDate: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
  });

  const [previewInvoice, setPreviewInvoice] = useState<InvoiceRecord | null>(
    null,
  );

  const { data: apiPayments } = useQuery({
    queryKey: ['payments', activeWorkspaceId, isDemoMode],
    queryFn: () =>
      apiFetch<PaymentRecord[]>(`/workspaces/${activeWorkspaceId}/payments`),
    enabled: !isDemoMode && !!activeWorkspaceId,
  });

  const { data: apiInvoices } = useQuery({
    queryKey: ['invoices', activeWorkspaceId, isDemoMode],
    queryFn: () =>
      apiFetch<InvoiceRecord[]>(`/workspaces/${activeWorkspaceId}/invoices`),
    enabled: !isDemoMode && !!activeWorkspaceId,
  });

  const { data: apiDeals } = useQuery({
    queryKey: ['collaborations', activeWorkspaceId, isDemoMode],
    queryFn: () =>
      apiFetch<CollaborationRecord[]>(
        `/workspaces/${activeWorkspaceId}/collaborations`,
      ),
    enabled: !isDemoMode && !!activeWorkspaceId,
  });

  const { data: apiProducts } = useQuery({
    queryKey: ['products', activeWorkspaceId],
    queryFn: () =>
      apiFetch<ProductRecord[]>(`/workspaces/${activeWorkspaceId}/products`),
    enabled: !!activeWorkspaceId,
  });

  const payments = apiPayments ?? [];
  const invoices = apiInvoices ?? [];
  const deals = apiDeals ?? [];
  const products = apiProducts ?? [];

  const paidPaymentsCount = payments.filter((p) => p.status === 'PAID').length;
  const pendingPaymentsCount = payments.length - paidPaymentsCount;
  const filteredPayments = payments.filter((p) => {
    if (payFilter === 'PAID') return p.status === 'PAID';
    if (payFilter === 'PENDING') return p.status !== 'PAID';
    return true;
  });

  // Exact live calculations shared with Home & Analytics
  const fin = computeFinanceSummary(
    payments,
    expenses,
    affiliates,
    products,
    deals,
  );
  const totalGross = fin.grossBooked;
  const totalReceived = fin.dealCashReceived;
  const totalOutstanding = fin.pendingPayments;
  const totalOverdue = fin.overduePayments;
  const totalExpenses = fin.totalExpenses;
  const totalAffiliate = fin.affiliateEarnings;
  const overallCashEarned = fin.overallCashEarned;
  const netProfit = fin.netProfit;

  const addExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expForm.title.trim() || !expForm.amount) return;
    setExpenses((prev) => [
      {
        id: `exp-${Date.now()}`,
        title: expForm.title.trim(),
        category: expForm.category,
        amount: Number(expForm.amount),
        date: new Date().toISOString(),
      },
      ...prev,
    ]);
    setExpForm({ title: '', category: 'Props & Gear', amount: '' });
  };

  const addAffiliate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!affForm.platform.trim() || !affForm.code.trim()) return;
    setAffiliates((prev) => [
      {
        id: `aff-${Date.now()}`,
        platform: affForm.platform.trim(),
        code: affForm.code.trim(),
        link: affForm.link || 'https://wishlink.com',
        commission: Number(affForm.commission) || 0,
        status: 'ACTIVE',
      },
      ...prev,
    ]);
    setAffForm({ platform: '', code: '', link: '', commission: '' });
  };

  const copyCode = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const recordTransactionMutation = useMutation({
    mutationFn: async () => {
      if (!recordTxPayment) return;
      const amt = Number(txForm.amount);
      if (!amt || amt <= 0) return;

      const formattedRef = txForm.reference.trim()
        ? `${txForm.method} · ${txForm.reference.trim()}`
        : txForm.method;

      if (isDemoMode) {
        setDemoPayments((prev) =>
          prev.map((p) => {
            if (p.id !== recordTxPayment.id) return p;
            const nextTxs = [
              ...p.transactions,
              {
                id: `tx-${Date.now()}`,
                amount: amt,
                paidAt: new Date().toISOString(),
                reference: formattedRef,
              },
            ];
            const net = Math.max(
              0,
              Number(p.totalAmount) - Number(p.tdsAmount || 0),
            );
            const rec = nextTxs.reduce((s, t) => s + Number(t.amount), 0);
            const nextStatus: PaymentRecord['status'] =
              rec >= net ? 'PAID' : 'PARTIALLY_PAID';
            return { ...p, transactions: nextTxs, status: nextStatus };
          }),
        );
        return;
      }

      return apiFetch(
        `/workspaces/${activeWorkspaceId}/payments/${recordTxPayment.id}/transactions`,
        {
          method: 'POST',
          body: JSON.stringify({
            amount: amt,
            reference: formattedRef,
            paidAt: new Date().toISOString(),
          }),
        },
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] });
      queryClient.invalidateQueries({ queryKey: ['finance-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      setRecordTxPayment(null);
      setTxForm({ amount: '', method: 'UPI', reference: '' });
    },
  });

  const createPaymentMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        collaborationId: payForm.collaborationId || deals[0]?.id,
        totalAmount: Number(payForm.totalAmount),
        tdsAmount: payForm.tdsAmount ? Number(payForm.tdsAmount) : 0,
        dueDate: payForm.dueDate
          ? new Date(payForm.dueDate).toISOString()
          : undefined,
        advanceAmount: payForm.advanceAmount
          ? Number(payForm.advanceAmount)
          : undefined,
        notes: payForm.notes || undefined,
      };
      if (isDemoMode) {
        const deal = deals.find((d) => d.id === payload.collaborationId);
        const created: PaymentRecord = {
          id: `pay-${Date.now()}`,
          collaborationId: payload.collaborationId,
          totalAmount: payload.totalAmount,
          tdsAmount: payload.tdsAmount,
          gstAmount: 0,
          currency: 'INR',
          dueDate: payload.dueDate,
          status: payload.advanceAmount ? 'PARTIALLY_PAID' : 'PENDING',
          notes: payload.notes,
          collaboration: deal
            ? { title: deal.title, brand: { name: deal.brand.name } }
            : undefined,
          transactions: payload.advanceAmount
            ? [
                {
                  id: `tx-${Date.now()}`,
                  amount: payload.advanceAmount,
                  paidAt: new Date().toISOString(),
                  reference: 'ADVANCE',
                },
              ]
            : [],
        };
        setDemoPayments((prev) => [created, ...prev]);
        return;
      }
      return apiFetch(`/workspaces/${activeWorkspaceId}/payments`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] });
      queryClient.invalidateQueries({ queryKey: ['finance-summary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      setNewPaymentOpen(false);
    },
  });

  const createInvoiceMutation = useMutation({
    mutationFn: async () => {
      const price = Number(invForm.unitPrice);
      const tax = Number(invForm.taxAmount || 0);
      const tds = Number(invForm.tdsAmount || 0);
      const payload = {
        collaborationId: invForm.collaborationId || deals[0]?.id,
        taxAmount: tax,
        tdsAmount: tds,
        dueDate: new Date(invForm.dueDate).toISOString(),
        items: [
          {
            description: invForm.description.trim(),
            quantity: 1,
            unitPrice: price,
          },
        ],
      };

      if (isDemoMode) {
        const deal = deals.find((d) => d.id === payload.collaborationId);
        const created: InvoiceRecord = {
          id: `inv-${Date.now()}`,
          collaborationId: payload.collaborationId,
          invoiceNumber: `INV-2026-0${22 + storeInvoices.length}`,
          subtotal: price,
          taxAmount: tax,
          tdsAmount: tds,
          totalAmount: price + tax - tds,
          currency: 'INR',
          issuedAt: new Date().toISOString(),
          dueDate: payload.dueDate,
          status: 'SENT',
          collaboration: deal
            ? { title: deal.title, brand: { name: deal.brand.name } }
            : undefined,
          items: [
            {
              id: `ii-${Date.now()}`,
              description: invForm.description,
              quantity: 1,
              unitPrice: price,
              lineTotal: price,
            },
          ],
        };
        setDemoInvoices((prev) => [created, ...prev]);
        return;
      }

      return apiFetch(`/workspaces/${activeWorkspaceId}/invoices`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      setNewInvoiceOpen(false);
    },
  });

  const updateInvoiceStatus = async (
    invoiceId: string,
    status: InvoiceRecord['status'],
  ) => {
    if (isDemoMode) {
      setDemoInvoices((prev) =>
        prev.map((inv) => (inv.id === invoiceId ? { ...inv, status } : inv)),
      );
      return;
    }
    await apiFetch(
      `/workspaces/${activeWorkspaceId}/invoices/${invoiceId}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
    );
    queryClient.invalidateQueries({ queryKey: ['invoices'] });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
            Finance, Payments & Invoices
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track deal payouts, partial advances, TDS/GST deductions, and branded invoices.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setNewPaymentOpen(true)}
          >
            <Plus className="h-3.5 w-3.5 text-violet-600" />
            Add Payment
          </Button>
          <Button size="sm" onClick={() => setNewInvoiceOpen(true)}>
            <Receipt className="h-3.5 w-3.5" />
            New Invoice
          </Button>
        </div>
      </div>

      {/* Overall Earned Hero Banner */}
      <Card className="overflow-hidden border-0 bg-gradient-to-br from-[#111118] via-violet-950 to-indigo-950 p-5 sm:p-6 text-white shadow-lg">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-violet-300">
              Overall Earned (All Time)
            </div>
            <div className="mt-1.5 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              {formatINR(overallCashEarned)}
            </div>
            <p className="mt-1 text-xs text-slate-300">
              Total cash received across all settled deals & affiliate payouts
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5 border-t border-white/10 pt-4 sm:border-t-0 sm:pt-0">
            <div>
              <div className="text-[11px] text-slate-400">Net Profit</div>
              <div className="mt-0.5 font-display text-base font-bold text-emerald-300">
                {formatINR(netProfit)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Expenses</div>
              <div className="mt-0.5 font-display text-base font-bold text-rose-300">
                -{formatINR(totalExpenses)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Affiliate</div>
              <div className="mt-0.5 font-display text-base font-bold text-sky-300">
                {formatINR(totalAffiliate)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Pending Cash</div>
              <div className="mt-0.5 font-display text-base font-bold text-amber-300">
                {formatINR(totalOutstanding)}
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* KPI Strip (2x2 compact on mobile, 4-col on desktop) */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Card className="p-3.5 sm:p-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-[11px] sm:text-xs font-medium text-slate-500">
              Gross Booked
            </div>
            <div className="mt-1 font-display text-lg sm:text-xl font-extrabold text-slate-900 truncate">
              {formatINR(totalGross)}
            </div>
          </div>
          <div className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
            <IndianRupee className="h-4 w-4" />
          </div>
        </Card>
        <Card className="p-3.5 sm:p-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-[11px] sm:text-xs font-medium text-slate-500">
              Received Cash
            </div>
            <div className="mt-1 font-display text-lg sm:text-xl font-extrabold text-emerald-600 truncate">
              {formatINR(totalReceived)}
            </div>
          </div>
          <div className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        </Card>
        <Card className="p-3.5 sm:p-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-[11px] sm:text-xs font-medium text-slate-500">
              Outstanding
            </div>
            <div className="mt-1 font-display text-lg sm:text-xl font-extrabold text-amber-600 truncate">
              {formatINR(totalOutstanding)}
            </div>
          </div>
          <div className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Wallet className="h-4 w-4" />
          </div>
        </Card>
        <Card className="p-3.5 sm:p-4 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-[11px] sm:text-xs font-medium text-slate-500">
              Overdue
            </div>
            <div className="mt-1 font-display text-lg sm:text-xl font-extrabold text-rose-600 truncate">
              {formatINR(totalOverdue)}
            </div>
          </div>
          <div className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <AlertCircle className="h-4 w-4" />
          </div>
        </Card>
      </div>

      {/* Mobile Clean Dropdowns (Section + Status) */}
      <div className="grid grid-cols-2 gap-2.5 md:hidden">
        <select
          aria-label="Money section"
          value={tab}
          onChange={(e) => setTab(e.target.value as typeof tab)}
          className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 shadow-2xs focus:border-violet-500 focus:outline-none"
        >
          <option value="timeline">Timeline ({payments.length})</option>
          <option value="payments">Table View</option>
          <option value="invoices">Invoices ({invoices.length})</option>
          <option value="expenses">Expenses ({expenses.length})</option>
          <option value="affiliate">
            Affiliate & Codes ({affiliates.length})
          </option>
        </select>

        {tab === 'timeline' || tab === 'payments' ? (
          <select
            aria-label="Payment status"
            value={payFilter}
            onChange={(e) =>
              setPayFilter(e.target.value as 'ALL' | 'PENDING' | 'PAID')
            }
            className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800 shadow-2xs focus:border-violet-500 focus:outline-none"
          >
            <option value="ALL">All ({payments.length})</option>
            <option value="PENDING">Pending ({pendingPaymentsCount})</option>
            <option value="PAID">✓ Paid ({paidPaymentsCount})</option>
          </select>
        ) : (
          <div />
        )}
      </div>

      {/* Desktop Tabs + All / Pending / Paid Filter */}
      <div className="hidden md:flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setTab('timeline')}
            className={cn(
              'rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer',
              tab === 'timeline'
                ? 'bg-violet-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50',
            )}
          >
            Payment Timeline ({payments.length})
          </button>
          <button
            onClick={() => setTab('payments')}
            className={cn(
              'rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer',
              tab === 'payments'
                ? 'bg-violet-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50',
            )}
          >
            Table View
          </button>
          <button
            onClick={() => setTab('invoices')}
            className={cn(
              'rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer',
              tab === 'invoices'
                ? 'bg-violet-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50',
            )}
          >
            Invoices ({invoices.length})
          </button>
          <button
            onClick={() => setTab('expenses')}
            className={cn(
              'rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer',
              tab === 'expenses'
                ? 'bg-violet-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50',
            )}
          >
            Expenses ({expenses.length})
          </button>
          <button
            onClick={() => setTab('affiliate')}
            className={cn(
              'rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer',
              tab === 'affiliate'
                ? 'bg-violet-600 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50',
            )}
          >
            Affiliate & Codes ({affiliates.length})
          </button>
        </div>

        {(tab === 'timeline' || tab === 'payments') && (
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            {(
              [
                { id: 'ALL', label: `All (${payments.length})` },
                { id: 'PENDING', label: `Pending (${pendingPaymentsCount})` },
                { id: 'PAID', label: `✓ Paid (${paidPaymentsCount})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                onClick={() => setPayFilter(f.id)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
                  payFilter === f.id
                    ? f.id === 'PAID'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900',
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* VISUAL PAYMENT TIMELINE */}
      {tab === 'timeline' && (
        <div className="space-y-4">
          {[...filteredPayments]
            .sort((a, b) => {
              const da = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
              const db = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
              return da - db;
            })
            .map((p) => {
              const net = Math.max(
                0,
                Number(p.totalAmount) - Number(p.tdsAmount || 0),
              );
              const rec = p.transactions.reduce(
                (s, t) => s + Number(t.amount),
                0,
              );
              const balance = Math.max(0, net - rec);
              const pct = net > 0 ? Math.min(100, Math.round((rec / net) * 100)) : 0;
              const daysDiff = p.dueDate
                ? Math.ceil(
                    (new Date(p.dueDate).getTime() - Date.now()) / 86400000,
                  )
                : null;
              const isOverdue = balance > 0 && daysDiff !== null && daysDiff < 0;

              return (
                <Card
                  key={p.id}
                  className={cn(
                    'p-5 space-y-4',
                    isOverdue && 'border-rose-200 bg-rose-50/20',
                  )}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-violet-700">
                          {p.brandName || p.collaboration?.brand.name || 'Brand'}
                        </span>
                        <Badge variant={PAY_STATUS_VARIANT[p.status]}>
                          {p.status.replace('_', ' ')}
                        </Badge>
                        {p.paymentTermsDay ? (
                          <Badge variant="slate">Net-{p.paymentTermsDay}</Badge>
                        ) : null}
                        {daysDiff !== null && balance > 0 && (
                          <Badge variant={isOverdue ? 'rose' : 'amber'}>
                            {isOverdue
                              ? `${Math.abs(daysDiff)} days overdue`
                              : daysDiff === 0
                                ? 'Due today'
                                : `Due in ${daysDiff} days`}
                          </Badge>
                        )}
                      </div>
                      <h3 className="mt-1 font-display text-base font-bold text-slate-900">
                        {p.collaborationTitle || p.collaboration?.title || 'Campaign Payment'}
                      </h3>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="text-[11px] text-slate-500">
                          {balance > 0 ? 'Balance Left' : 'Paid in Full'}
                        </div>
                        <div className="font-display text-lg font-extrabold text-slate-900">
                          {balance > 0 ? formatINR(balance) : formatINR(rec)}
                        </div>
                      </div>
                      {balance > 0 && (
                        <Button
                          size="sm"
                          onClick={() => {
                            setRecordTxPayment(p);
                            setTxForm({
                              amount: String(balance),
                              method: 'UPI',
                              reference: '',
                            });
                          }}
                        >
                          <ArrowDownLeft className="h-3.5 w-3.5" />
                          Log Payout
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div>
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                      <span>
                        Received{' '}
                        <strong className="text-emerald-700">
                          {formatINR(rec)}
                        </strong>{' '}
                        of <strong>{formatINR(net)}</strong> net (Gross{' '}
                        {formatINR(p.totalAmount)})
                      </span>
                      <span className="font-bold text-slate-700">{pct}%</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all',
                          pct >= 100
                            ? 'bg-emerald-500'
                            : isOverdue
                              ? 'bg-rose-500'
                              : 'bg-violet-600',
                        )}
                        style={{ width: `${Math.max(pct, rec > 0 ? 8 : 0)}%` }}
                      />
                    </div>
                  </div>

                  {/* Visual Milestone Steps */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 text-xs">
                    <div className="rounded-xl bg-slate-50 px-3 py-2 border border-slate-100">
                      <div className="text-[10px] font-bold uppercase text-slate-400">
                        1. Advance / Received
                      </div>
                      <div className="mt-0.5 font-semibold text-slate-800">
                        {p.transactions.length > 0
                          ? `${formatINR(rec)} on ${formatShortDate(p.transactions[0].paidAt)}`
                          : 'No advance yet'}
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 px-3 py-2 border border-slate-100">
                      <div className="text-[10px] font-bold uppercase text-slate-400">
                        2. Final Due Date
                      </div>
                      <div
                        className={cn(
                          'mt-0.5 font-semibold',
                          isOverdue ? 'text-rose-600' : 'text-slate-800',
                        )}
                      >
                        {formatDate(p.dueDate)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-slate-50 px-3 py-2 border border-slate-100">
                      <div className="text-[10px] font-bold uppercase text-slate-400">
                        3. Reference / Notes
                      </div>
                      <div className="mt-0.5 truncate font-medium text-slate-600">
                        {p.transactions[p.transactions.length - 1]?.reference ||
                          p.notes ||
                          'Pending payout'}
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
        </div>
      )}

      {/* PAYMENTS TABLE */}
      {tab === 'payments' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500">
                <tr>
                  <th className="px-4 py-3">Brand & Campaign</th>
                  <th className="px-4 py-3">Gross / TDS</th>
                  <th className="px-4 py-3">Received</th>
                  <th className="px-4 py-3">Balance</th>
                  <th className="px-4 py-3">Due Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPayments.map((p) => {
                  const net = Math.max(
                    0,
                    Number(p.totalAmount) - Number(p.tdsAmount || 0),
                  );
                  const rec = p.transactions.reduce(
                    (s, t) => s + Number(t.amount),
                    0,
                  );
                  const balance = Math.max(0, net - rec);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <div className="text-xs font-bold text-violet-700">
                          {p.brandName || p.collaboration?.brand.name || 'Brand'}
                        </div>
                        <div className="font-semibold text-slate-900">
                          {p.collaborationTitle || p.collaboration?.title || 'Campaign'}
                        </div>
                        {p.transactions.length > 0 && (
                          <div className="mt-1 text-[11px] text-slate-400">
                            Last UTR: {p.transactions[p.transactions.length - 1].reference || 'Logged'}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <div className="font-bold text-slate-900">
                          {formatINR(p.totalAmount)}
                        </div>
                        {Number(p.tdsAmount) > 0 && (
                          <div className="text-slate-400">
                            TDS -{formatINR(p.tdsAmount)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-emerald-700">
                        {formatINR(rec)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900">
                        {formatINR(balance)}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {formatShortDate(p.dueDate)}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant={PAY_STATUS_VARIANT[p.status]}>
                          {p.status.replace('_', ' ')}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {balance > 0 ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setRecordTxPayment(p);
                              setTxForm({
                                amount: String(balance),
                                method: 'UPI',
                                reference: '',
                              });
                            }}
                          >
                            <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-600" />
                            Log Payout
                          </Button>
                        ) : (
                          <span className="text-xs font-semibold text-emerald-600">
                            Settled
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* INVOICES TABLE */}
      {tab === 'invoices' && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500">
                <tr>
                  <th className="px-4 py-3">Invoice #</th>
                  <th className="px-4 py-3">Brand & Campaign</th>
                  <th className="px-4 py-3">Issued / Due</th>
                  <th className="px-4 py-3">Net Payable</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-mono text-xs font-bold text-slate-900">
                      {inv.invoiceNumber}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-xs font-bold text-violet-700">
                        {inv.brandName || inv.collaboration?.brand.name || 'Brand'}
                      </div>
                      <div className="text-xs text-slate-600">
                        {inv.collaborationTitle || inv.collaboration?.title || 'Campaign'}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      {formatShortDate(inv.issuedAt)} →{' '}
                      <strong>{formatShortDate(inv.dueDate)}</strong>
                    </td>
                    <td className="px-4 py-3.5 font-bold text-slate-900">
                      {formatINR(inv.totalAmount)}
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        value={inv.status}
                        onChange={(e) =>
                          updateInvoiceStatus(
                            inv.id,
                            e.target.value as InvoiceRecord['status'],
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700"
                      >
                        {(
                          [
                            'DRAFT',
                            'SENT',
                            'PARTIALLY_PAID',
                            'PAID',
                            'OVERDUE',
                            'CANCELLED',
                          ] as const
                        ).map((st) => (
                          <option key={st} value={st}>
                            {st.replace('_', ' ')}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => setPreviewInvoice(inv)}
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Preview / PDF
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* EXPENSES & NET PROFIT TAB */}
      {tab === 'expenses' && (
        <div className="space-y-4">
          <Card className="p-4">
            <form
              onSubmit={addExpense}
              className="grid grid-cols-1 sm:grid-cols-4 gap-2.5"
            >
              <input
                required
                value={expForm.title}
                onChange={(e) =>
                  setExpForm({ ...expForm, title: e.target.value })
                }
                placeholder="Enter expense title (e.g. Props, Outfit, Editor)"
                className="sm:col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <select
                value={expForm.category}
                onChange={(e) =>
                  setExpForm({ ...expForm, category: e.target.value })
                }
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="Props & Gear">Props & Gear</option>
                <option value="Editor">Editor / Team</option>
                <option value="Software">Software / Apps</option>
                <option value="Outfits & Beauty">Outfits & Beauty</option>
                <option value="Travel & Studio">Travel & Studio</option>
              </select>
              <div className="flex gap-2">
                <input
                  type="number"
                  required
                  min={1}
                  value={expForm.amount}
                  onChange={(e) =>
                    setExpForm({ ...expForm, amount: e.target.value })
                  }
                  placeholder="Enter amount"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <Button type="submit" size="sm">
                  Add
                </Button>
              </div>
            </form>
          </Card>

          <Card className="divide-y divide-slate-100 overflow-hidden">
            {expenses.map((exp) => (
              <div
                key={exp.id}
                className="flex items-center justify-between gap-3 px-5 py-3.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                    <TrendingDown className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-900">
                      {exp.title}
                    </div>
                    <div className="text-xs text-slate-500">
                      {exp.category} · {formatShortDate(exp.date)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-display text-sm font-extrabold text-rose-600">
                    -{formatINR(exp.amount)}
                  </span>
                  <button
                    onClick={() =>
                      setExpenses((prev) => prev.filter((x) => x.id !== exp.id))
                    }
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </Card>
        </div>
      )}

      {/* AFFILIATE & DISCOUNT CODES TAB */}
      {tab === 'affiliate' && (
        <div className="space-y-4">
          <Card className="p-4">
            <form
              onSubmit={addAffiliate}
              className="grid grid-cols-1 sm:grid-cols-4 gap-2.5"
            >
              <input
                required
                value={affForm.platform}
                onChange={(e) =>
                  setAffForm({ ...affForm, platform: e.target.value })
                }
                placeholder="Enter platform name (e.g. Wishlink, Amazon)"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                value={affForm.code}
                onChange={(e) =>
                  setAffForm({ ...affForm, code: e.target.value })
                }
                placeholder="Enter discount code or affiliate link"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="number"
                min={0}
                value={affForm.commission}
                onChange={(e) =>
                  setAffForm({ ...affForm, commission: e.target.value })
                }
                placeholder="Enter commission earned"
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <Button type="submit" size="sm">
                <Plus className="h-4 w-4" />
                Save Code
              </Button>
            </form>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {affiliates.map((aff) => (
              <Card key={aff.id} className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-violet-700">
                      <Tag className="h-3.5 w-3.5" />
                      {aff.platform}
                    </div>
                    <div className="mt-1 font-mono text-base font-extrabold text-slate-900">
                      {aff.code}
                    </div>
                  </div>
                  <Badge variant="emerald">{formatINR(aff.commission)}</Badge>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => copyCode(aff.id, aff.code)}
                  >
                    {copiedId === aff.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedId === aff.id ? 'Copied!' : 'Copy Code'}
                  </Button>
                  <div className="flex items-center gap-1.5">
                    <a
                      href={aff.link}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                    <button
                      onClick={() =>
                        setAffiliates((prev) =>
                          prev.filter((x) => x.id !== aff.id),
                        )
                      }
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Record Payout Modal */}
      <Modal
        open={!!recordTxPayment}
        onClose={() => setRecordTxPayment(null)}
        title="Record Received Payment"
        subtitle={
          recordTxPayment
            ? `${recordTxPayment.brandName || recordTxPayment.collaboration?.brand.name || 'Brand'} — ${recordTxPayment.collaborationTitle || recordTxPayment.collaboration?.title || 'Campaign'}`
            : undefined
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            recordTransactionMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Amount Received (₹) *
              </label>
              <input
                type="number"
                required
                min={1}
                value={txForm.amount}
                onChange={(e) => setTxForm({ ...txForm, amount: e.target.value })}
                placeholder="Enter received amount"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Payment Method
              </label>
              <select
                value={txForm.method}
                onChange={(e) => setTxForm({ ...txForm, method: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="UPI">UPI</option>
                <option value="NEFT">NEFT</option>
                <option value="IMPS">IMPS</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="PayPal">PayPal / Wire</option>
              </select>
            </div>
          </div>
          {recordTxPayment && (
            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2 text-xs text-slate-600">
              <span>
                Agreed: <strong>{formatINR(recordTxPayment.totalAmount)}</strong> · TDS:{' '}
                <strong>{formatINR(recordTxPayment.tdsAmount || 0)}</strong>
              </span>
              <span className="font-bold text-emerald-700">
                Net Receivable:{' '}
                {formatINR(
                  Math.max(
                    0,
                    Number(recordTxPayment.totalAmount) -
                      Number(recordTxPayment.tdsAmount || 0),
                  ),
                )}
              </span>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Transaction Reference (UTR / Ref #)
            </label>
            <input
              value={txForm.reference}
              onChange={(e) =>
                setTxForm({ ...txForm, reference: e.target.value })
              }
              placeholder="Enter UTR, UPI, or bank reference number"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setRecordTxPayment(null)}
            >
              Cancel
            </Button>
            <Button type="submit">Record Payment</Button>
          </div>
        </form>
      </Modal>

      {/* New Payment Schedule Modal */}
      <Modal
        open={newPaymentOpen}
        onClose={() => setNewPaymentOpen(false)}
        title="Add Payment Schedule"
        subtitle="Link a deal payout with optional TDS and upfront advance."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createPaymentMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Collaboration
            </label>
            <select
              value={payForm.collaborationId}
              onChange={(e) =>
                setPayForm({ ...payForm, collaborationId: e.target.value })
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
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Total (₹) *
              </label>
              <input
                type="number"
                required
                value={payForm.totalAmount}
                onChange={(e) =>
                  setPayForm({ ...payForm, totalAmount: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                TDS (₹)
              </label>
              <input
                type="number"
                value={payForm.tdsAmount}
                onChange={(e) =>
                  setPayForm({ ...payForm, tdsAmount: e.target.value })
                }
                placeholder="Enter amount (optional)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Advance Paid (₹)
              </label>
              <input
                type="number"
                value={payForm.advanceAmount}
                onChange={(e) =>
                  setPayForm({ ...payForm, advanceAmount: e.target.value })
                }
                placeholder="Enter amount (optional)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Payment Due Date
            </label>
            <input
              type="date"
              value={payForm.dueDate}
              onChange={(e) =>
                setPayForm({ ...payForm, dueDate: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setNewPaymentOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Save Payment</Button>
          </div>
        </form>
      </Modal>

      {/* Generate Invoice Modal */}
      <Modal
        open={newInvoiceOpen}
        onClose={() => setNewInvoiceOpen(false)}
        title="Generate Brand Invoice"
        subtitle="Auto-numbered invoice with TDS & GST support."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createInvoiceMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Collaboration
            </label>
            <select
              value={invForm.collaborationId}
              onChange={(e) =>
                setInvForm({ ...invForm, collaborationId: e.target.value })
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
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Line Item Description *
            </label>
            <input
              required
              value={invForm.description}
              onChange={(e) =>
                setInvForm({ ...invForm, description: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Amount (₹) *
              </label>
              <input
                type="number"
                required
                value={invForm.unitPrice}
                onChange={(e) =>
                  setInvForm({ ...invForm, unitPrice: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                GST (₹)
              </label>
              <input
                type="number"
                value={invForm.taxAmount}
                onChange={(e) =>
                  setInvForm({ ...invForm, taxAmount: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                TDS (₹)
              </label>
              <input
                type="number"
                value={invForm.tdsAmount}
                onChange={(e) =>
                  setInvForm({ ...invForm, tdsAmount: e.target.value })
                }
                placeholder="Enter amount (optional)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Due Date *
            </label>
            <input
              type="date"
              required
              value={invForm.dueDate}
              onChange={(e) =>
                setInvForm({ ...invForm, dueDate: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setNewInvoiceOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Generate Invoice</Button>
          </div>
        </form>
      </Modal>

      {/* Printable Invoice Preview Modal */}
      <Modal
        open={!!previewInvoice}
        onClose={() => setPreviewInvoice(null)}
        title={`Invoice ${previewInvoice?.invoiceNumber || ''}`}
        maxWidth="max-w-2xl"
      >
        {previewInvoice && (
          <div className="space-y-6">
            <div className="rounded-xl border border-slate-200 p-6 bg-white space-y-5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-display text-lg font-extrabold text-violet-700">
                    {activeWs?.name || 'Creator Desk Studio'}
                  </div>
                  <div className="text-xs text-slate-500">
                    {user?.name} · {user?.email}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-sm font-bold text-slate-900">
                    {previewInvoice.invoiceNumber}
                  </div>
                  <Badge variant={INV_STATUS_VARIANT[previewInvoice.status]}>
                    {previewInvoice.status}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs border-y border-slate-100 py-3">
                <div>
                  <div className="text-slate-400 font-semibold uppercase">
                    Billed To
                  </div>
                  <div className="mt-1 font-bold text-slate-900">
                    {previewInvoice.brandName || previewInvoice.collaboration?.brand.name || 'Brand'}
                  </div>
                  <div className="text-slate-600">
                    {previewInvoice.collaborationTitle || previewInvoice.collaboration?.title || 'Campaign'}
                  </div>
                </div>
                <div className="text-right">
                  <div>
                    Issued: <strong>{formatDate(previewInvoice.issuedAt)}</strong>
                  </div>
                  <div className="mt-1">
                    Due Date: <strong>{formatDate(previewInvoice.dueDate)}</strong>
                  </div>
                </div>
              </div>

              <table className="w-full text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 text-left">Description</th>
                    <th className="py-2 text-right">Qty</th>
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {previewInvoice.items.map((it) => (
                    <tr key={it.id}>
                      <td className="py-2.5 font-medium text-slate-800">
                        {it.description}
                      </td>
                      <td className="py-2.5 text-right text-slate-600">
                        {it.quantity}
                      </td>
                      <td className="py-2.5 text-right font-semibold text-slate-900">
                        {formatINR(it.lineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="border-t border-slate-200 pt-3 space-y-1 text-xs text-right">
                <div>Subtotal: {formatINR(previewInvoice.subtotal)}</div>
                {Number(previewInvoice.taxAmount) > 0 && (
                  <div>GST: +{formatINR(previewInvoice.taxAmount)}</div>
                )}
                {Number(previewInvoice.tdsAmount) > 0 && (
                  <div className="text-slate-500">
                    TDS Deduction: -{formatINR(previewInvoice.tdsAmount)}
                  </div>
                )}
                <div className="pt-2 font-display text-base font-extrabold text-slate-900">
                  Net Payable: {formatINR(previewInvoice.totalAmount)}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setPreviewInvoice(null)}
              >
                Close
              </Button>
              <Button onClick={() => window.print()}>
                <Printer className="h-3.5 w-3.5" />
                Print / Save PDF
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
