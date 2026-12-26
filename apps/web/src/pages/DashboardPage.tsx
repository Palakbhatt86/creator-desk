import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Briefcase,
  IndianRupee,
  Clock,
  CheckCircle2,
  Circle,
  Plus,
  ArrowRight,
  Clapperboard,
  Gift,
  Sparkles,
  Calendar,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useWorkspaceDataStore } from '@/store/workspaceDataStore';
import { computeFinanceSummary } from '@/lib/calculations';
import { apiFetch } from '@/lib/api';
import { formatINR, formatShortDate } from '@/lib/utils';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { type ContentItemRecord, type DEMO_DASHBOARD } from '@/data/demoData';

export function DashboardPage() {
  const navigate = useNavigate();
  const { user, activeWorkspaceId, workspaces, isDemoMode } = useAuthStore();
  const activeWs = workspaces.find((w) => w.id === activeWorkspaceId);
  const currency = activeWs?.currency || 'INR';

  const {
    brands,
    collaborations,
    payments,
    expenses,
    affiliates,
    products,
    followUps,
    contentItems: storeContent,
    tasks,
    setTasks,
  } = useWorkspaceDataStore();

  const [quickTask, setQuickTask] = useState('');

  const { data: apiDashboard } = useQuery({
    queryKey: ['dashboard', activeWorkspaceId, isDemoMode],
    queryFn: () =>
      apiFetch<typeof DEMO_DASHBOARD>(
        `/workspaces/${activeWorkspaceId}/dashboard`,
      ),
    enabled: !isDemoMode && !!activeWorkspaceId,
  });

  const { data: apiFinanceSummary } = useQuery({
    queryKey: ['finance-summary', activeWorkspaceId, isDemoMode],
    queryFn: () =>
      apiFetch<{
        bookedRevenue: number;
        receivedRevenue: number;
        outstandingRevenue: number;
        monthlyRevenue: number;
        overdueAmount: number;
        barterValue: number;
        overdueCount: number;
      }>(`/workspaces/${activeWorkspaceId}/finance/summary`),
    enabled: !isDemoMode && !!activeWorkspaceId,
  });

  const { data: apiContent } = useQuery({
    queryKey: ['content', activeWorkspaceId, isDemoMode],
    queryFn: () =>
      apiFetch<ContentItemRecord[]>(
        `/workspaces/${activeWorkspaceId}/content`,
      ),
    enabled: !isDemoMode && !!activeWorkspaceId,
  });

  const fin = computeFinanceSummary(
    payments,
    expenses,
    affiliates,
    products,
    collaborations,
  );

  const liveActiveDeals = collaborations.filter(
    (c) => !['COMPLETED', 'REJECTED', 'CANCELLED'].includes(c.stage),
  ).length;

  const liveUpcomingDeliverables = collaborations
    .flatMap((c) =>
      c.deliverables
        .filter((d) => d.status !== 'PUBLISHED')
        .map((d) => ({
          id: d.id,
          title: d.title,
          brandName: c.brand.name,
          submissionDeadline: d.submissionDeadline,
          publishDeadline: d.publishDeadline,
        })),
    )
    .slice(0, 3);

  const overallEarned = isDemoMode
    ? fin.overallCashEarned
    : (apiFinanceSummary?.receivedRevenue ?? apiDashboard?.receivedRevenue ?? 0);
  const monthlyEarned = isDemoMode
    ? fin.monthlyEarnings
    : (apiFinanceSummary?.monthlyRevenue ?? apiDashboard?.monthlyEarnings ?? 0);
  const pendingPayments = isDemoMode
    ? fin.pendingPayments
    : (apiFinanceSummary?.outstandingRevenue ?? apiDashboard?.pendingPayments ?? 0);
  const overdueAmount = isDemoMode
    ? fin.overduePayments
    : (apiFinanceSummary?.overdueAmount ?? 0);
  const liveNetProfit = Math.max(0, overallEarned - fin.totalExpenses);
  const activeDeals = isDemoMode
    ? liveActiveDeals
    : (apiDashboard?.activeDeals ?? 0);
  const pendingDeliverables = isDemoMode
    ? liveUpcomingDeliverables.length
    : (apiDashboard?.pendingDeliverables ?? 0);
  const upcomingDeliverables = isDemoMode
    ? liveUpcomingDeliverables
    : (apiDashboard?.upcomingDeliverables ?? []);

  const contentItems = isDemoMode ? storeContent : (apiContent ?? []);
  const upcomingPosts = contentItems
    .filter((c) => c.status !== 'PUBLISHED' && c.scheduledAt)
    .slice(0, 4);

  const totalBrandsCount = isDemoMode
    ? brands.length
    : (apiDashboard?.totalBrands ?? 0);
  const confirmedDealsCount = isDemoMode
    ? collaborations.filter((c) =>
        [
          'CONFIRMED',
          'IN_PROGRESS',
          'DRAFT_SUBMITTED',
          'APPROVAL',
          'PUBLISHED',
          'PAYMENT_PENDING',
          'COMPLETED',
        ].includes(c.stage),
      ).length
    : Object.entries(apiDashboard?.pipelineCounts ?? {})
        .filter(([k]) => !['INQUIRY', 'NEGOTIATION', 'REJECTED', 'CANCELLED'].includes(k))
        .reduce((s, [, v]) => s + Number(v || 0), 0);
  const paidCollabsCount = isDemoMode
    ? collaborations.filter((c) => c.type === 'PAID' || c.type === 'UGC').length
    : (apiDashboard?.totalDeals ?? 0);
  const prBarterValue = isDemoMode
    ? fin.totalPrBarterValue
    : (apiFinanceSummary?.barterValue ?? apiDashboard?.barterValue ?? 0);
  const followUpsDueCount = followUps.filter((f) => f.status === 'PENDING').length;
  const contentToPostCount = contentItems.filter(
    (c) => c.status !== 'PUBLISHED' && c.status !== 'ARCHIVED',
  ).length;

  const addQuickTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTask.trim()) return;
    setTasks((prev) => [
      {
        id: `t-${Date.now()}`,
        title: quickTask.trim(),
        tag: 'Today',
        priority: 'MEDIUM',
        done: false,
        due: 'Today',
      },
      ...prev,
    ]);
    setQuickTask('');
  };

  return (
    <div className="space-y-8">
      {/* Simple Friendly Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Hey {user?.name?.split(' ')[0] || 'Creator'} 👋
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Everything important for your day, in one calm view.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/ai-assistant')}
          >
            <Sparkles className="h-4 w-4 text-violet-600" />
            AI Auto-Create
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/content?new=1')}
          >
            <Plus className="h-4 w-4 text-violet-600" />
            New Idea
          </Button>
          <Button size="sm" onClick={() => navigate('/collaborations?new=1')}>
            <Plus className="h-4 w-4" />
            New Deal
          </Button>
        </div>
      </div>

      {/* 3 Big Clear Numbers (Live Calculated) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card
          onClick={() => navigate('/finance')}
          className="p-5 hover:border-violet-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Overall Earned (Total)
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <IndianRupee className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-slate-900">
            {formatINR(overallEarned, currency)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            This month:{' '}
            <strong className="text-emerald-700">
              {formatINR(monthlyEarned, currency)}
            </strong>{' '}
            · Net profit:{' '}
            <strong className="text-slate-700">
              {formatINR(liveNetProfit, currency)}
            </strong>
          </div>
        </Card>

        <Card
          onClick={() => navigate('/finance')}
          className="p-5 hover:border-violet-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Waiting for Payment
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-amber-600">
            {formatINR(pendingPayments, currency)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {overdueAmount > 0 ? (
              <span className="font-semibold text-rose-600">
                {formatINR(overdueAmount, currency)} overdue →
              </span>
            ) : (
              'Follow up & track payouts →'
            )}
          </div>
        </Card>

        <Card
          onClick={() => navigate('/collaborations')}
          className="p-5 hover:border-violet-300 hover:shadow-md transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Active Brand Deals
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <Briefcase className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-slate-900">
            {activeDeals}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {pendingDeliverables} deliverables coming up →
          </div>
        </Card>
      </div>

      {/* Guided 3-Step Quick Start for brand-new workspaces */}
      {totalBrandsCount === 0 && activeDeals === 0 && contentItems.length === 0 && (
        <Card className="border-violet-200/80 bg-gradient-to-br from-violet-50/80 via-white to-indigo-50/60 p-5 sm:p-6">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-700">
                <Sparkles className="h-3.5 w-3.5" />
                Quick Start — 3 easy steps
              </div>
              <h2 className="mt-1 font-display text-lg font-bold text-slate-900">
                Start tracking your creator business in 30 seconds
              </h2>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              {
                step: '1',
                title: 'Add your first Brand Deal',
                desc: 'Paid, UGC, or Barter — type any brand name right in the form',
                to: '/collaborations?new=1',
              },
              {
                step: '2',
                title: 'Save a Content Idea',
                desc: 'Capture your next Reel, hook, or script before you forget',
                to: '/content?new=1',
              },
              {
                step: '3',
                title: 'Log a PR Box',
                desc: 'Track incoming packages, values & posting deadlines',
                to: '/pr-products?new=1',
              },
            ].map((item) => (
              <button
                key={item.step}
                type="button"
                onClick={() => navigate(item.to)}
                className="flex items-start gap-3 rounded-xl border border-slate-200/90 bg-white p-3.5 text-left transition hover:border-violet-400 hover:shadow-sm cursor-pointer"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-600 text-xs font-bold text-white">
                  {item.step}
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900">
                    {item.title}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 leading-snug">
                    {item.desc}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </Card>
      )}

      {/* Compact Collab Hub KPI Strip (Matches all 8 Workbook Dashboard Metrics) */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Total Brands', value: String(totalBrandsCount), to: '/brands' },
          { label: 'Confirmed Deals', value: String(confirmedDealsCount), to: '/collaborations' },
          { label: 'Paid Collabs', value: String(paidCollabsCount), to: '/collaborations' },
          { label: 'PR / Barter', value: formatINR(prBarterValue, currency), to: '/pr-products' },
          { label: 'Follow-ups Due', value: String(followUpsDueCount), to: '/tasks' },
          { label: 'Content to Post', value: String(contentToPostCount), to: '/content' },
        ].map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => navigate(kpi.to)}
            className="rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-left transition hover:border-violet-300 hover:bg-violet-50/30 cursor-pointer"
          >
            <div className="truncate text-[11px] font-medium text-slate-500">
              {kpi.label}
            </div>
            <div className="mt-0.5 font-display text-base font-extrabold text-slate-900 truncate">
              {kpi.value}
            </div>
          </button>
        ))}
      </div>

      {/* Main 2-Column Calm Focus Area */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left: Today's Checklist */}
        <Card className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                To Do Today
              </h2>
              <p className="text-xs text-slate-500">
                Check things off as you finish them
              </p>
            </div>
            <Badge variant="violet">
              {tasks.filter((t) => !t.done).length} left
            </Badge>
          </div>

          <form onSubmit={addQuickTask} className="flex gap-2">
            <input
              value={quickTask}
              onChange={(e) => setQuickTask(e.target.value)}
              placeholder="Enter a task for today and press Enter..."
              className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm focus:border-violet-500 focus:bg-white focus:outline-none"
            />
            <Button type="submit" size="sm" variant="secondary">
              Add
            </Button>
          </form>

          <div className="space-y-2">
            {tasks.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-400">
                No tasks yet — type anything above and press Enter.
              </div>
            )}
            {tasks.map((task) => (
              <button
                key={task.id}
                onClick={() =>
                  setTasks((prev) =>
                    prev.map((t) =>
                      t.id === task.id ? { ...t, done: !t.done } : t,
                    ),
                  )
                }
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-3 text-left hover:bg-slate-100/80 transition cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {task.done ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                  ) : (
                    <Circle className="h-5 w-5 shrink-0 text-slate-300" />
                  )}
                  <span
                    className={`truncate text-sm font-medium ${
                      task.done
                        ? 'line-through text-slate-400'
                        : 'text-slate-800'
                    }`}
                  >
                    {task.title}
                  </span>
                </div>
                <span className="shrink-0 text-xs text-slate-400">
                  {task.due}
                </span>
              </button>
            ))}
          </div>
        </Card>

        {/* Right: Coming Up Next */}
        <Card className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Coming Up Next
              </h2>
              <p className="text-xs text-slate-500">
                Your next scheduled posts & brand deadlines
              </p>
            </div>
            <button
              onClick={() => navigate('/calendar')}
              className="text-xs font-semibold text-violet-600 hover:underline cursor-pointer"
            >
              Calendar →
            </button>
          </div>

          <div className="space-y-2.5">
            {upcomingPosts.length === 0 && upcomingDeliverables.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-200 py-8 text-center">
                <p className="text-xs font-medium text-slate-500">
                  Nothing scheduled yet — you’re all clear!
                </p>
                <div className="mt-3 flex items-center justify-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => navigate('/content?new=1')}
                  >
                    + Plan a Post
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => navigate('/collaborations?new=1')}
                  >
                    + Add Deal
                  </Button>
                </div>
              </div>
            )}
            {upcomingPosts.map((item) => (
              <div
                key={item.id}
                onClick={() => navigate('/content')}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3.5 hover:border-violet-200 hover:bg-violet-50/20 transition cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="h-9 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.series?.color || '#7C3AED' }}
                  />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-900">
                      {item.title}
                    </div>
                    <div className="truncate text-xs text-slate-500">
                      {item.platform} ·{' '}
                      {item.series?.name || item.category || item.contentType}
                    </div>
                  </div>
                </div>
                <div className="shrink-0 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Calendar className="h-3.5 w-3.5 text-violet-500" />
                  {formatShortDate(item.scheduledAt)}
                </div>
              </div>
            ))}

            {upcomingDeliverables.slice(0, 2).map((d) => (
              <div
                key={d.id}
                onClick={() => navigate('/collaborations')}
                className="flex items-center justify-between gap-3 rounded-xl border border-amber-100 bg-amber-50/40 p-3.5 hover:border-amber-300 transition cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-900">
                    {d.brandName}: {d.title}
                  </div>
                  <div className="text-xs text-amber-800/80">
                    Brand deadline · Submit by{' '}
                    {formatShortDate(d.submissionDeadline || d.publishDeadline)}
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-amber-600" />
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* 4 Big Friendly Shortcuts */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            label: 'Content Ideas',
            desc: 'Plan reels & scripts',
            icon: Clapperboard,
            color: 'bg-pink-50 text-pink-600',
            to: '/content',
          },
          {
            label: 'Brand Deals',
            desc: 'Track active deals',
            icon: Briefcase,
            color: 'bg-violet-50 text-violet-600',
            to: '/collaborations',
          },
          {
            label: 'PR Boxes',
            desc: 'Packages & tracking',
            icon: Gift,
            color: 'bg-emerald-50 text-emerald-600',
            to: '/pr-products',
          },
          {
            label: 'Ask AI Helper',
            desc: 'Ideas & email drafts',
            icon: Sparkles,
            color: 'bg-amber-50 text-amber-600',
            to: '/ai-assistant',
          },
        ].map((tile) => {
          const Icon = tile.icon;
          return (
            <Card
              key={tile.label}
              onClick={() => navigate(tile.to)}
              className="p-3.5 sm:p-4 hover:border-violet-300 hover:shadow-md transition cursor-pointer flex items-center gap-3"
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tile.color}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="truncate font-display text-sm font-bold text-slate-900">
                  {tile.label}
                </div>
                <div className="truncate text-xs text-slate-500">
                  {tile.desc}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
