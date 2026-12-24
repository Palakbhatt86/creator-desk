import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  TrendingUp,
  IndianRupee,
  Award,
  Gift,
  Building2,
  BarChart3,
  Plus,
  ExternalLink,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuthStore } from '@/store/authStore';
import { useWorkspaceDataStore } from '@/store/workspaceDataStore';
import { computeAnalytics } from '@/lib/calculations';
import { apiFetch } from '@/lib/api';
import { cn, formatINR, formatShortDate } from '@/lib/utils';
import { Badge, Button, Card, Modal } from '@/components/ui/primitives';
import { type ContentItemRecord } from '@/data/demoData';

interface AnalyticsData {
  averageDealValue: number;
  negotiationUpliftTotal: number;
  negotiationUpliftPercent: number;
  completedCampaigns: number;
  totalPrBarterValue: number;
  byCollaborationType: { type: string; count: number; value: number }[];
  topBrands: {
    brandId: string;
    brandName: string;
    dealCount: number;
    totalValue: number;
  }[];
  monthlyEarnings: { month: string; amount: number }[];
  paymentAgeing: {
    current: number;
    days1to15: number;
    days16to30: number;
    over30Days: number;
  };
}

const DEMO_ANALYTICS: AnalyticsData = {
  averageDealValue: 26500,
  negotiationUpliftTotal: 34500,
  negotiationUpliftPercent: 24,
  completedCampaigns: 14,
  totalPrBarterValue: 42800,
  byCollaborationType: [
    { type: 'PAID', count: 10, value: 265000 },
    { type: 'UGC', count: 4, value: 78000 },
    { type: 'PR', count: 5, value: 31500 },
    { type: 'BARTER', count: 3, value: 11300 },
  ],
  topBrands: [
    { brandId: 'br-1', brandName: 'Nykaa', dealCount: 4, totalValue: 95000 },
    { brandId: 'br-2', brandName: 'Dot & Key', dealCount: 3, totalValue: 62000 },
    { brandId: 'br-3', brandName: 'Minimalist', dealCount: 2, totalValue: 36000 },
    { brandId: 'br-4', brandName: 'Plum Goodness', dealCount: 2, totalValue: 30000 },
  ],
  monthlyEarnings: [
    { month: 'Jul', amount: 38000 },
    { month: 'Aug', amount: 52000 },
    { month: 'Sep', amount: 48000 },
    { month: 'Oct', amount: 71000 },
    { month: 'Nov', amount: 84000 },
    { month: 'Dec', amount: 62000 },
  ],
  paymentAgeing: {
    current: 31500,
    days1to15: 13500,
    days16to30: 0,
    over30Days: 0,
  },
};

export function AnalyticsPage() {
  const queryClient = useQueryClient();
  const { activeWorkspaceId, isDemoMode } = useAuthStore();
  const {
    collaborations,
    payments,
    products,
    contentItems: storeContent,
    setContentItems: setStoreContent,
  } = useWorkspaceDataStore();

  const [tab, setTab] = useState<'business' | 'performance'>('business');
  const [logOpen, setLogOpen] = useState(false);
  const [perfForm, setPerfForm] = useState({
    collabCode: '',
    brandName: '',
    title: '',
    platform: 'INSTAGRAM',
    contentType: 'REEL',
    postDate: new Date().toISOString().slice(0, 10),
    publishedUrl: '',
    views: '',
    reach: '',
    likes: '',
    comments: '',
    shares: '',
    saves: '',
    profileVisits: '',
    followersGained: '',
    notes: '',
  });

  const { data } = useQuery({
    queryKey: ['analytics', activeWorkspaceId, isDemoMode],
    queryFn: () =>
      apiFetch<AnalyticsData>(`/workspaces/${activeWorkspaceId}/analytics`),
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

  const contentItems = isDemoMode ? storeContent : (apiContent ?? []);
  const trackedPosts = contentItems.filter(
    (c) =>
      c.status === 'PUBLISHED' ||
      (c.views ?? 0) > 0 ||
      (c.reach ?? 0) > 0 ||
      (c.likes ?? 0) > 0,
  );

  const logPerformanceMutation = useMutation({
    mutationFn: async () => {
      const metaPrefix = [
        perfForm.collabCode.trim() ? `ID:${perfForm.collabCode.trim()}` : '',
        perfForm.brandName.trim() ? `Brand:${perfForm.brandName.trim()}` : '',
        perfForm.profileVisits ? `ProfileVisits:${perfForm.profileVisits}` : '',
        perfForm.notes.trim(),
      ]
        .filter(Boolean)
        .join(' | ');

      const payload = {
        title:
          perfForm.title.trim() ||
          `${perfForm.brandName.trim() || 'Campaign'} ${perfForm.contentType}`,
        platform: perfForm.platform,
        contentType: perfForm.contentType,
        status: 'PUBLISHED' as const,
        publishedAt: perfForm.postDate
          ? new Date(perfForm.postDate).toISOString()
          : new Date().toISOString(),
        publishedUrl: perfForm.publishedUrl.trim() || undefined,
        views: perfForm.views ? Number(perfForm.views) : 0,
        reach: perfForm.reach ? Number(perfForm.reach) : 0,
        likes: perfForm.likes ? Number(perfForm.likes) : 0,
        comments: perfForm.comments ? Number(perfForm.comments) : 0,
        shares: perfForm.shares ? Number(perfForm.shares) : 0,
        saves: perfForm.saves ? Number(perfForm.saves) : 0,
        followersGained: perfForm.followersGained
          ? Number(perfForm.followersGained)
          : 0,
        notes: metaPrefix || undefined,
      };

      if (isDemoMode) {
        setStoreContent((prev) => [
          {
            id: `perf-${Date.now()}`,
            ...payload,
            hashtags: [],
          },
          ...prev,
        ]);
        return;
      }

      return apiFetch(`/workspaces/${activeWorkspaceId}/content`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['content'] });
      setLogOpen(false);
      setPerfForm({
        collabCode: '',
        brandName: '',
        title: '',
        platform: 'INSTAGRAM',
        contentType: 'REEL',
        postDate: new Date().toISOString().slice(0, 10),
        publishedUrl: '',
        views: '',
        reach: '',
        likes: '',
        comments: '',
        shares: '',
        saves: '',
        profileVisits: '',
        followersGained: '',
        notes: '',
      });
    },
  });

  const liveLocal = computeAnalytics(collaborations, payments, products);
  const report = isDemoMode ? liveLocal : (data ?? liveLocal);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">
            Business Analytics & Performance
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track revenue, negotiation uplift, and post-level engagement metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              onClick={() => setTab('business')}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
                tab === 'business'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-600 hover:text-slate-900',
              )}
            >
              Business Overview
            </button>
            <button
              onClick={() => setTab('performance')}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
                tab === 'performance'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-600 hover:text-slate-900',
              )}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Post Performance ({trackedPosts.length})
            </button>
          </div>
          {tab === 'performance' && (
            <Button size="sm" onClick={() => setLogOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Log Post Metrics
            </Button>
          )}
        </div>
      </div>

      {tab === 'business' && (
        <>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Average Deal Value</span>
            <IndianRupee className="h-4 w-4 text-violet-600" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-slate-900">
            {formatINR(report.averageDealValue)}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Negotiation Uplift</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-emerald-600">
            +{formatINR(report.negotiationUpliftTotal)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            +{report.negotiationUpliftPercent}% above initial brand offers
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Completed Campaigns</span>
            <Award className="h-4 w-4 text-sky-600" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-slate-900">
            {report.completedCampaigns}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>PR & Barter Value</span>
            <Gift className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-slate-900">
            {formatINR(report.totalPrBarterValue)}
          </div>
        </Card>
      </div>

      {/* Charts & Top Brands */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h2 className="font-display text-base font-bold text-slate-900 mb-1">
            6-Month Cash Payout Trend
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Confirmed cash payments received per month
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={report.monthlyEarnings}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#E2E8F0"
                  vertical={false}
                />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickFormatter={(v) => `₹${v / 1000}k`}
                />
                <Tooltip
                  formatter={(v: number) => formatINR(v)}
                  contentStyle={{ borderRadius: '12px', fontSize: '12px' }}
                />
                <Bar dataKey="amount" fill="#7C3AED" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              Top Profitable Brands
            </h2>
            <Building2 className="h-4 w-4 text-violet-600" />
          </div>
          <div className="space-y-3">
            {report.topBrands.map((b, idx) => (
              <div
                key={b.brandId}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-700">
                    {idx + 1}
                  </span>
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      {b.brandName}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {b.dealCount} deals
                    </div>
                  </div>
                </div>
                <div className="font-display text-sm font-extrabold text-slate-900">
                  {formatINR(b.totalValue)}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Deal Type Breakdown + Payment Ageing */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-display text-base font-bold text-slate-900 mb-4">
            Revenue by Collaboration Type
          </h2>
          <div className="space-y-3">
            {report.byCollaborationType.map((row) => (
              <div
                key={row.type}
                className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <Badge variant="violet">{row.type}</Badge>
                  <span className="text-slate-500">{row.count} campaigns</span>
                </div>
                <span className="font-display text-sm font-extrabold text-slate-900">
                  {formatINR(row.value)}
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-base font-bold text-slate-900 mb-4">
            Outstanding Payment Ageing
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Not Due Yet', value: report.paymentAgeing.current, tone: 'text-emerald-700 bg-emerald-50' },
              { label: '1–15 Days Overdue', value: report.paymentAgeing.days1to15, tone: 'text-amber-700 bg-amber-50' },
              { label: '16–30 Days Overdue', value: report.paymentAgeing.days16to30, tone: 'text-orange-700 bg-orange-50' },
              { label: '30+ Days Overdue', value: report.paymentAgeing.over30Days, tone: 'text-rose-700 bg-rose-50' },
            ].map((b) => (
              <div key={b.label} className={`rounded-xl p-4 ${b.tone}`}>
                <div className="text-xs font-semibold opacity-80">{b.label}</div>
                <div className="mt-1 font-display text-xl font-extrabold">
                  {formatINR(b.value)}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
        </>
      )}

      {/* POST & CAMPAIGN PERFORMANCE TRACKER (Matches Performance Sheet) */}
      {tab === 'performance' && (
        <div className="space-y-4">
          {trackedPosts.length === 0 ? (
            <Card className="p-10 text-center">
              <BarChart3 className="mx-auto h-9 w-9 text-violet-400" />
              <p className="mt-2 text-sm font-semibold text-slate-800">
                No post performance metrics logged yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Log Views, Reach, Likes, Comments, Shares, Saves & Follows Gained — Engagements and Engagement Rate % calculate automatically.
              </p>
              <Button size="sm" className="mt-4" onClick={() => setLogOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                Log First Post
              </Button>
            </Card>
          ) : (
            <Card className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <th className="px-4 py-3">Post / Campaign</th>
                    <th className="px-3 py-3">Platform</th>
                    <th className="px-3 py-3">Posted</th>
                    <th className="px-3 py-3 text-right">Views</th>
                    <th className="px-3 py-3 text-right">Reach</th>
                    <th className="px-3 py-3 text-right">Engagements</th>
                    <th className="px-3 py-3 text-right">Eng. Rate</th>
                    <th className="px-3 py-3 text-right">Follows</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {trackedPosts.map((post) => {
                    const likes = Number(post.likes || 0);
                    const comments = Number(post.comments || 0);
                    const shares = Number(post.shares || 0);
                    const saves = Number(post.saves || 0);
                    const engagements = likes + comments + shares + saves;
                    const reach = Number(post.reach || 0);
                    const engRate =
                      reach > 0 ? ((engagements / reach) * 100).toFixed(2) : '0.00';

                    return (
                      <tr key={post.id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">
                            {post.title}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                            {post.collaboration?.brand?.name && (
                              <span>{post.collaboration.brand.name}</span>
                            )}
                            {post.publishedUrl && (
                              <a
                                href={post.publishedUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-0.5 text-violet-600 hover:underline"
                              >
                                Link <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <Badge variant="slate">{post.platform}</Badge>
                        </td>
                        <td className="px-3 py-3 text-slate-600 whitespace-nowrap">
                          {formatShortDate(post.publishedAt || post.scheduledAt)}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-slate-900">
                          {(post.views ?? 0).toLocaleString('en-IN')}
                        </td>
                        <td className="px-3 py-3 text-right text-slate-700">
                          {reach.toLocaleString('en-IN')}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-violet-700">
                          {engagements.toLocaleString('en-IN')}
                          <div className="text-[10px] font-normal text-slate-400">
                            {likes}L · {comments}C · {shares}Sh · {saves}Sv
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right">
                          <Badge
                            variant={Number(engRate) >= 5 ? 'emerald' : 'sky'}
                          >
                            {engRate}%
                          </Badge>
                        </td>
                        <td className="px-3 py-3 text-right font-semibold text-emerald-700">
                          +{(post.followersGained ?? 0).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>
          )}
        </div>
      )}

      {/* Log Post Performance Modal */}
      <Modal
        open={logOpen}
        onClose={() => setLogOpen(false)}
        title="Log Campaign Post Performance"
        subtitle="Engagements and Engagement Rate % are calculated automatically."
        maxWidth="max-w-lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            logPerformanceMutation.mutate();
          }}
          className="space-y-3.5"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Post / Campaign Title *
              </label>
              <input
                required
                value={perfForm.title}
                onChange={(e) =>
                  setPerfForm({ ...perfForm, title: e.target.value })
                }
                placeholder="Enter post or campaign title"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Brand Name
              </label>
              <input
                value={perfForm.brandName}
                onChange={(e) =>
                  setPerfForm({ ...perfForm, brandName: e.target.value })
                }
                placeholder="Enter brand name"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Collab ID
              </label>
              <input
                value={perfForm.collabCode}
                onChange={(e) =>
                  setPerfForm({ ...perfForm, collabCode: e.target.value })
                }
                placeholder="e.g. COL001"
                className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Platform
              </label>
              <select
                value={perfForm.platform}
                onChange={(e) =>
                  setPerfForm({ ...perfForm, platform: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
              >
                <option value="INSTAGRAM">Instagram</option>
                <option value="YOUTUBE">YouTube</option>
                <option value="TIKTOK">TikTok</option>
                <option value="LINKEDIN">LinkedIn</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Post Date
              </label>
              <input
                type="date"
                value={perfForm.postDate}
                onChange={(e) =>
                  setPerfForm({ ...perfForm, postDate: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Live Content URL
            </label>
            <input
              value={perfForm.publishedUrl}
              onChange={(e) =>
                setPerfForm({ ...perfForm, publishedUrl: e.target.value })
              }
              placeholder="Enter Instagram Reel or YouTube link"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                ['views', 'Views'],
                ['reach', 'Reach'],
                ['likes', 'Likes'],
                ['comments', 'Comments'],
                ['shares', 'Shares'],
                ['saves', 'Saves'],
                ['profileVisits', 'Profile Visits'],
                ['followersGained', 'Follows Gained'],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  {label}
                </label>
                <input
                  type="number"
                  min={0}
                  value={perfForm[key]}
                  onChange={(e) =>
                    setPerfForm({ ...perfForm, [key]: e.target.value })
                  }
                  placeholder="0"
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                />
              </div>
            ))}
          </div>

          {/* Live Formula Preview */}
          {(() => {
            const eng =
              Number(perfForm.likes || 0) +
              Number(perfForm.comments || 0) +
              Number(perfForm.shares || 0) +
              Number(perfForm.saves || 0);
            const r = Number(perfForm.reach || 0);
            const er = r > 0 ? ((eng / r) * 100).toFixed(2) : '0.00';
            return (
              <div className="flex items-center justify-between rounded-xl bg-violet-50 px-3.5 py-2 text-xs text-violet-900">
                <span>
                  Auto Engagements: <strong>{eng.toLocaleString('en-IN')}</strong>
                </span>
                <span>
                  Engagement Rate: <strong>{er}%</strong>
                </span>
              </div>
            );
          })()}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setLogOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={logPerformanceMutation.isPending}>
              {logPerformanceMutation.isPending ? 'Saving...' : 'Save Metrics'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
