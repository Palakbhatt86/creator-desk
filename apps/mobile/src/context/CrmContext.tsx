import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  AiAnswerDto,
  AnalyticsReportDto,
  BrandDto,
  CalendarEventDto,
  CollaborationDto,
  CollaborationStage,
  CollaborationType,
  DashboardSummaryDto,
  DeliverableStatus,
  DeliverableType,
  FinanceSummaryDto,
  FollowUpDto,
  formatCurrency,
  InvoiceDto,
  PaymentDto,
  ProductCategory,
  ProductDto,
  ReminderDto,
  SocialPlatform,
  UsageRightDto,
  UsageRightType,
} from '@creator-desk/shared';
import { api } from '../lib/api';
import { useAuth } from './AuthContext';

const NOW = new Date().toISOString();

const DEMO_BRANDS: BrandDto[] = [
  {
    id: 'demo-brand-1',
    workspaceId: 'demo-ws-creator',
    name: 'Mamaearth',
    logoUrl: null,
    category: 'Skincare & Beauty',
    website: 'https://mamaearth.in',
    instagramHandle: '@mamaearth.in',
    agencyName: 'XYZ Media',
    relationshipStatus: 'ACTIVE',
    notes: 'Prefers 45-60s skincare routine reels with natural daylight.',
    contacts: [
      {
        id: 'c1',
        brandId: 'demo-brand-1',
        name: 'Riya Mehta',
        role: 'Influencer Marketing Manager',
        email: 'riya@mamaearth.in',
        phone: '+91 98765 43210',
        instagram: '@riyamehta',
        isPrimary: true,
      },
    ],
    collaborationCount: 2,
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: 'demo-brand-2',
    workspaceId: 'demo-ws-creator',
    name: 'Dot & Key',
    logoUrl: null,
    category: 'Skincare',
    website: 'https://dotandkey.com',
    instagramHandle: '@dotandkey.skincare',
    agencyName: null,
    relationshipStatus: 'ACTIVE',
    notes: 'Fast approvals, 30-day payment terms.',
    contacts: [
      {
        id: 'c2',
        brandId: 'demo-brand-2',
        name: 'Aarav Kapoor',
        role: 'Brand Partnerships',
        email: 'aarav@dotandkey.com',
        phone: null,
        instagram: null,
        isPrimary: true,
      },
    ],
    collaborationCount: 1,
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: 'demo-brand-3',
    workspaceId: 'demo-ws-creator',
    name: 'Nykaa Fashion',
    logoUrl: null,
    category: 'Fashion & Lifestyle',
    website: 'https://nykaafashion.com',
    instagramHandle: '@nykaafashion',
    agencyName: 'Spark Talent',
    relationshipStatus: 'PROSPECT',
    notes: 'Reached out for festive styling reel.',
    contacts: [],
    collaborationCount: 1,
    createdAt: NOW,
    updatedAt: NOW,
  },
];

const DEMO_COLLABS: CollaborationDto[] = [
  {
    id: 'demo-deal-1',
    workspaceId: 'demo-ws-creator',
    brandId: 'demo-brand-1',
    brand: {
      id: 'demo-brand-1',
      name: 'Mamaearth',
      instagramHandle: '@mamaearth.in',
      category: 'Skincare & Beauty',
    },
    title: 'Winter Glow Serum Reel',
    type: 'PAID',
    platform: 'INSTAGRAM',
    stage: 'IN_PROGRESS',
    offeredAmount: 12000,
    finalAmount: 15000,
    barterValue: null,
    currency: 'INR',
    receivedAt: NOW,
    startDate: NOW,
    endDate: null,
    brief: '1 Instagram Collab Reel + 2 Stories with link sticker.',
    notes: 'Negotiated up from ₹12,000 to ₹15,000.',
    deliverables: [
      {
        id: 'del-1',
        collaborationId: 'demo-deal-1',
        title: '60s Serum Routine Collab Reel',
        type: 'INSTAGRAM_REEL',
        platform: 'INSTAGRAM',
        quantity: 1,
        scriptDeadline: null,
        shootDeadline: null,
        submissionDeadline: NOW,
        approvalDeadline: null,
        publishDeadline: NOW,
        completedAt: null,
        status: 'EDITING',
        draftUrl: null,
        liveUrl: null,
        brandFeedback: null,
        revisionCount: 0,
      },
      {
        id: 'del-2',
        collaborationId: 'demo-deal-1',
        title: '2x Product Link Stories',
        type: 'INSTAGRAM_STORY',
        platform: 'INSTAGRAM',
        quantity: 2,
        scriptDeadline: null,
        shootDeadline: null,
        submissionDeadline: null,
        approvalDeadline: null,
        publishDeadline: NOW,
        completedAt: null,
        status: 'PENDING',
        draftUrl: null,
        liveUrl: null,
        brandFeedback: null,
        revisionCount: 0,
      },
    ],
    deliverableCount: 2,
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: 'demo-deal-2',
    workspaceId: 'demo-ws-creator',
    brandId: 'demo-brand-2',
    brand: {
      id: 'demo-brand-2',
      name: 'Dot & Key',
      instagramHandle: '@dotandkey.skincare',
      category: 'Skincare',
    },
    title: 'Vitamin C Sunscreen Campaign',
    type: 'PAID',
    platform: 'INSTAGRAM',
    stage: 'PAYMENT_PENDING',
    offeredAmount: 10000,
    finalAmount: 12500,
    barterValue: null,
    currency: 'INR',
    receivedAt: NOW,
    startDate: NOW,
    endDate: null,
    brief: '1 Reel + 30 days paid ad usage rights.',
    notes: 'Reel live — waiting for final payout.',
    deliverables: [
      {
        id: 'del-3',
        collaborationId: 'demo-deal-2',
        title: 'Sunscreen GRWM Reel',
        type: 'INSTAGRAM_REEL',
        platform: 'INSTAGRAM',
        quantity: 1,
        scriptDeadline: null,
        shootDeadline: null,
        submissionDeadline: null,
        approvalDeadline: null,
        publishDeadline: NOW,
        completedAt: NOW,
        status: 'PUBLISHED',
        draftUrl: null,
        liveUrl: 'https://instagram.com/reel/example',
        brandFeedback: 'Loved it!',
        revisionCount: 0,
      },
    ],
    deliverableCount: 1,
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: 'demo-deal-3',
    workspaceId: 'demo-ws-creator',
    brandId: 'demo-brand-3',
    brand: {
      id: 'demo-brand-3',
      name: 'Nykaa Fashion',
      instagramHandle: '@nykaafashion',
      category: 'Fashion & Lifestyle',
    },
    title: 'Festive Haul Styling Reel',
    type: 'PAID',
    platform: 'INSTAGRAM',
    stage: 'NEGOTIATION',
    offeredAmount: 18000,
    finalAmount: 22000,
    barterValue: null,
    currency: 'INR',
    receivedAt: NOW,
    startDate: null,
    endDate: null,
    brief: '3-outfit transition reel + raw footage.',
    notes: 'Sent rate card for ₹22,000 including raw clips.',
    deliverables: [],
    deliverableCount: 0,
    createdAt: NOW,
    updatedAt: NOW,
  },
];

const DEMO_PAYMENTS: PaymentDto[] = [
  {
    id: 'demo-pay-1',
    collaborationId: 'demo-deal-1',
    collaborationTitle: 'Winter Glow Serum Reel',
    brandName: 'Mamaearth',
    totalAmount: 15000,
    tdsAmount: 1500,
    gstAmount: 0,
    receivedAmount: 5000,
    outstandingAmount: 8500,
    currency: 'INR',
    paymentTermsDay: 30,
    dueDate: new Date(Date.now() + 12 * 86400000).toISOString(),
    status: 'PARTIALLY_PAID',
    notes: '₹5,000 advance received on signing.',
    transactions: [
      {
        id: 'tx-1',
        paymentId: 'demo-pay-1',
        amount: 5000,
        paidAt: NOW,
        reference: 'UPI-4092817263',
        receiptUrl: null,
      },
    ],
    createdAt: NOW,
  },
  {
    id: 'demo-pay-2',
    collaborationId: 'demo-deal-2',
    collaborationTitle: 'Vitamin C Sunscreen Campaign',
    brandName: 'Dot & Key',
    totalAmount: 12500,
    tdsAmount: 0,
    gstAmount: 0,
    receivedAmount: 0,
    outstandingAmount: 12500,
    currency: 'INR',
    paymentTermsDay: 15,
    dueDate: new Date(Date.now() - 2 * 86400000).toISOString(),
    status: 'OVERDUE',
    notes: 'Invoice sent — follow up with Aarav.',
    transactions: [],
    createdAt: NOW,
  },
];

const DEMO_INVOICES: InvoiceDto[] = [
  {
    id: 'demo-inv-1',
    workspaceId: 'demo-ws-creator',
    collaborationId: 'demo-deal-2',
    collaborationTitle: 'Vitamin C Sunscreen Campaign',
    brandName: 'Dot & Key',
    invoiceNumber: 'INV-2026-0001',
    subtotal: 12500,
    taxAmount: 0,
    tdsAmount: 0,
    totalAmount: 12500,
    currency: 'INR',
    issuedAt: NOW,
    dueDate: new Date(Date.now() - 2 * 86400000).toISOString(),
    status: 'OVERDUE',
    items: [
      {
        id: 'item-1',
        description: '1x Sunscreen GRWM Reel + 30d Ad Usage',
        quantity: 1,
        unitPrice: 12500,
        lineTotal: 12500,
      },
    ],
  },
];

const DEMO_FOLLOW_UPS: FollowUpDto[] = [
  {
    id: 'demo-fu-1',
    collaborationId: 'demo-deal-2',
    collaborationTitle: 'Vitamin C Sunscreen Campaign',
    brandName: 'Dot & Key',
    reason: "Brand hasn't made payment (2 days overdue)",
    notes: 'Send polite WhatsApp & email nudge to Aarav.',
    scheduledAt: new Date(Date.now() - 3600000).toISOString(),
    status: 'PENDING',
  },
  {
    id: 'demo-fu-2',
    collaborationId: 'demo-deal-3',
    collaborationTitle: 'Festive Haul Styling Reel',
    brandName: 'Nykaa Fashion',
    reason: "Brand hasn't replied to quotation",
    notes: 'Follow up on ₹22,000 rate card.',
    scheduledAt: new Date(Date.now() + 86400000).toISOString(),
    status: 'PENDING',
  },
];

const DEMO_REMINDERS: ReminderDto[] = [
  {
    id: 'demo-rem-1',
    workspaceId: 'demo-ws-creator',
    title: 'Payment follow-up due · Dot & Key',
    message: '₹12,500 for Vitamin C Sunscreen Campaign is overdue.',
    scheduledAt: new Date(Date.now() - 7200000).toISOString(),
    snoozedUntil: null,
    channel: 'IN_APP',
    status: 'SCHEDULED',
    isOverdue: true,
  },
  {
    id: 'demo-rem-2',
    workspaceId: 'demo-ws-creator',
    title: 'Usage rights expiring in 5 days · Mamaearth',
    message: 'Negotiate renewal fee before paid ad rights expire.',
    scheduledAt: new Date(Date.now() + 86400000).toISOString(),
    snoozedUntil: null,
    channel: 'IN_APP',
    status: 'SCHEDULED',
    isOverdue: false,
  },
];

const DEMO_USAGE_RIGHTS: UsageRightDto[] = [
  {
    id: 'demo-ur-1',
    collaborationId: 'demo-deal-1',
    collaborationTitle: 'Winter Glow Serum Reel',
    brandName: 'Mamaearth',
    type: 'PAID_ADS',
    startDate: new Date(Date.now() - 85 * 86400000).toISOString(),
    expiryDate: new Date(Date.now() + 5 * 86400000).toISOString(),
    platforms: ['Instagram', 'Meta Ads'],
    whitelisting: true,
    exclusivityDays: 30,
    renewalFee: 8000,
    daysUntilExpiry: 5,
    expiringSoon: true,
  },
];

const DEMO_PRODUCTS: ProductDto[] = [
  {
    id: 'demo-prod-1',
    workspaceId: 'demo-ws-creator',
    brandId: 'demo-brand-1',
    brandName: 'Mamaearth',
    collaborationId: null,
    name: 'Winter Hydration PR Kit (5 items)',
    category: 'PR_PACKAGE',
    estimatedValue: 4500,
    trackingNumber: 'BLUEDART-88392',
    expectedDeliveryDate: new Date(Date.now() + 2 * 86400000).toISOString(),
    deliveredAt: null,
    postingObligation: false,
    createdAt: NOW,
  },
  {
    id: 'demo-prod-2',
    workspaceId: 'demo-ws-creator',
    brandId: 'demo-brand-3',
    brandName: 'Nykaa Fashion',
    collaborationId: null,
    name: 'Festive Kurta Set (Barter)',
    category: 'BARTER',
    estimatedValue: 3800,
    trackingNumber: 'DELHIVERY-51209',
    expectedDeliveryDate: NOW,
    deliveredAt: NOW,
    postingObligation: true,
    createdAt: NOW,
  },
];

interface CrmContextValue {
  brands: BrandDto[];
  collaborations: CollaborationDto[];
  payments: PaymentDto[];
  invoices: InvoiceDto[];
  followUps: FollowUpDto[];
  reminders: ReminderDto[];
  usageRights: UsageRightDto[];
  products: ProductDto[];
  calendarEvents: CalendarEventDto[];
  financeSummary: FinanceSummaryDto;
  analytics: AnalyticsReportDto;
  dashboard: DashboardSummaryDto;
  loading: boolean;
  refreshAll: () => Promise<void>;
  createBrand: (payload: {
    name: string;
    category?: string;
    instagramHandle?: string;
    agencyName?: string;
    contactName?: string;
    contactEmail?: string;
    notes?: string;
  }) => Promise<BrandDto>;
  createCollaboration: (payload: {
    brandId: string;
    title: string;
    type: CollaborationType;
    platform: SocialPlatform;
    stage?: CollaborationStage;
    offeredAmount?: number;
    finalAmount?: number;
    barterValue?: number;
    notes?: string;
  }) => Promise<CollaborationDto>;
  moveCollaborationStage: (
    collaborationId: string,
    stage: CollaborationStage,
  ) => Promise<void>;
  addDeliverable: (
    collaborationId: string,
    payload: { title: string; type: DeliverableType; quantity?: number },
  ) => Promise<void>;
  updateDeliverableStatus: (
    collaborationId: string,
    deliverableId: string,
    status: DeliverableStatus,
  ) => Promise<void>;
  createPayment: (payload: {
    collaborationId: string;
    totalAmount: number;
    tdsAmount?: number;
    paymentTermsDay?: number;
    advanceAmount?: number;
    notes?: string;
  }) => Promise<void>;
  recordTransaction: (
    paymentId: string,
    payload: { amount: number; reference?: string },
  ) => Promise<void>;
  createInvoice: (payload: {
    collaborationId: string;
    dueDate: string;
    description: string;
    amount: number;
    tdsAmount?: number;
  }) => Promise<void>;
  createFollowUp: (payload: {
    collaborationId: string;
    reason: string;
    notes?: string;
    scheduledAt: string;
  }) => Promise<void>;
  completeFollowUp: (followUpId: string) => Promise<void>;
  snoozeReminder: (reminderId: string, minutes: number) => Promise<void>;
  completeReminder: (reminderId: string) => Promise<void>;
  createUsageRight: (payload: {
    collaborationId: string;
    type: UsageRightType;
    durationMonths: number;
    whitelisting?: boolean;
    renewalFee?: number;
  }) => Promise<void>;
  createProduct: (payload: {
    name: string;
    category: ProductCategory;
    brandId?: string;
    estimatedValue?: number;
    trackingNumber?: string;
    postingObligation?: boolean;
  }) => Promise<void>;
  toggleProductDelivered: (productId: string) => Promise<void>;
  askAssistant: (question: string) => Promise<AiAnswerDto>;
}

const CrmContext = createContext<CrmContextValue | null>(null);

function computeDemoDashboard(
  brands: BrandDto[],
  collaborations: CollaborationDto[],
  payments: PaymentDto[],
): DashboardSummaryDto {
  const pipelineCounts: Record<string, number> = {};
  let activeDeals = 0;
  let bookedRevenue = 0;
  let barterValue = 0;
  const upcomingDeliverables: DashboardSummaryDto['upcomingDeliverables'] = [];

  for (const deal of collaborations) {
    pipelineCounts[deal.stage] = (pipelineCounts[deal.stage] || 0) + 1;
    if (!['COMPLETED', 'REJECTED', 'CANCELLED'].includes(deal.stage)) {
      activeDeals += 1;
    }
    if (!['INQUIRY', 'NEGOTIATION', 'REJECTED', 'CANCELLED'].includes(deal.stage)) {
      bookedRevenue += deal.finalAmount ?? deal.offeredAmount ?? 0;
      barterValue += deal.barterValue ?? 0;
    }
    for (const del of deal.deliverables || []) {
      if (del.status !== 'PUBLISHED') {
        upcomingDeliverables.push({
          id: del.id,
          title: del.title,
          type: del.type,
          status: del.status,
          publishDeadline: del.publishDeadline,
          submissionDeadline: del.submissionDeadline,
          collaborationId: deal.id,
          collaborationTitle: deal.title,
          brandName: deal.brand?.name || 'Brand',
        });
      }
    }
  }

  const receivedRevenue = payments.reduce((s, p) => s + p.receivedAmount, 0);
  const pendingPayments = payments.reduce((s, p) => s + p.outstandingAmount, 0);

  return {
    activeDeals,
    totalDeals: collaborations.length,
    totalBrands: brands.length,
    pendingDeliverables: upcomingDeliverables.length,
    bookedRevenue,
    receivedRevenue,
    pendingPayments,
    monthlyEarnings: receivedRevenue,
    barterValue,
    pipelineCounts,
    upcomingDeliverables,
    recentActivity: [
      {
        id: 'act-1',
        entityType: 'COLLABORATION',
        entityId: 'demo-deal-1',
        action: 'Moved "Winter Glow Serum Reel" to IN PROGRESS',
        createdAt: NOW,
      },
      {
        id: 'act-2',
        entityType: 'BRAND',
        entityId: 'demo-brand-3',
        action: 'Added brand Nykaa Fashion',
        createdAt: NOW,
      },
    ],
  };
}

export function CrmProvider({ children }: { children: React.ReactNode }) {
  const { accessToken, activeWorkspace, isDemoMode } = useAuth();
  const [brands, setBrands] = useState<BrandDto[]>(DEMO_BRANDS);
  const [collaborations, setCollaborations] =
    useState<CollaborationDto[]>(DEMO_COLLABS);
  const [payments, setPayments] = useState<PaymentDto[]>(DEMO_PAYMENTS);
  const [invoices, setInvoices] = useState<InvoiceDto[]>(DEMO_INVOICES);
  const [followUps, setFollowUps] = useState<FollowUpDto[]>(DEMO_FOLLOW_UPS);
  const [reminders, setReminders] = useState<ReminderDto[]>(DEMO_REMINDERS);
  const [usageRights, setUsageRights] =
    useState<UsageRightDto[]>(DEMO_USAGE_RIGHTS);
  const [products, setProducts] = useState<ProductDto[]>(DEMO_PRODUCTS);
  const [remoteAnalytics, setRemoteAnalytics] =
    useState<AnalyticsReportDto | null>(null);
  const [remoteCalendar, setRemoteCalendar] = useState<
    CalendarEventDto[] | null
  >(null);
  const [remoteFinance, setRemoteFinance] = useState<FinanceSummaryDto | null>(
    null,
  );
  const [remoteDashboard, setRemoteDashboard] =
    useState<DashboardSummaryDto | null>(null);
  const [loading, setLoading] = useState(false);

  const refreshAll = useCallback(async () => {
    if (isDemoMode || !accessToken || !activeWorkspace) {
      if (isDemoMode) {
        setRemoteDashboard(null);
        setRemoteFinance(null);
        setRemoteCalendar(null);
        setRemoteAnalytics(null);
      }
      return;
    }
    setLoading(true);
    try {
      const [b, c, d, p, inv, f, fu, rem, ur, cal, prod, an] =
        await Promise.all([
          api.listBrands(accessToken, activeWorkspace.id),
          api.listCollaborations(accessToken, activeWorkspace.id),
          api.getDashboard(accessToken, activeWorkspace.id),
          api.listPayments(accessToken, activeWorkspace.id),
          api.listInvoices(accessToken, activeWorkspace.id),
          api.getFinanceSummary(accessToken, activeWorkspace.id),
          api.listFollowUps(accessToken, activeWorkspace.id),
          api.listReminders(accessToken, activeWorkspace.id),
          api.listUsageRights(accessToken, activeWorkspace.id),
          api.getCalendar(accessToken, activeWorkspace.id),
          api.listProducts(accessToken, activeWorkspace.id),
          api.getAnalytics(accessToken, activeWorkspace.id),
        ]);
      setBrands(b);
      setCollaborations(c);
      setRemoteDashboard(d);
      setPayments(p);
      setInvoices(inv);
      setRemoteFinance(f);
      setFollowUps(fu);
      setReminders(rem);
      setUsageRights(ur);
      setRemoteCalendar(cal);
      setProducts(prod);
      setRemoteAnalytics(an);
    } finally {
      setLoading(false);
    }
  }, [accessToken, activeWorkspace, isDemoMode]);

  useEffect(() => {
    if (isDemoMode) {
      setBrands(DEMO_BRANDS);
      setCollaborations(DEMO_COLLABS);
      setPayments(DEMO_PAYMENTS);
      setInvoices(DEMO_INVOICES);
      setFollowUps(DEMO_FOLLOW_UPS);
      setReminders(DEMO_REMINDERS);
      setUsageRights(DEMO_USAGE_RIGHTS);
      setProducts(DEMO_PRODUCTS);
      setRemoteDashboard(null);
      setRemoteFinance(null);
      setRemoteCalendar(null);
      setRemoteAnalytics(null);
    } else if (accessToken && activeWorkspace) {
      refreshAll().catch(() => {});
    }
  }, [isDemoMode, accessToken, activeWorkspace, refreshAll]);

  const createBrand = useCallback(
    async (payload: {
      name: string;
      category?: string;
      instagramHandle?: string;
      agencyName?: string;
      contactName?: string;
      contactEmail?: string;
      notes?: string;
    }) => {
      if (isDemoMode || !accessToken || !activeWorkspace) {
        const now = new Date().toISOString();
        const created: BrandDto = {
          id: `demo-brand-${Date.now()}`,
          workspaceId: activeWorkspace?.id || 'demo-ws-creator',
          name: payload.name,
          logoUrl: null,
          category: payload.category || null,
          website: null,
          instagramHandle: payload.instagramHandle || null,
          agencyName: payload.agencyName || null,
          relationshipStatus: 'ACTIVE',
          notes: payload.notes || null,
          contacts: payload.contactName
            ? [
                {
                  id: `c-${Date.now()}`,
                  brandId: `demo-brand-${Date.now()}`,
                  name: payload.contactName,
                  role: 'Primary Contact',
                  email: payload.contactEmail || null,
                  phone: null,
                  instagram: null,
                  isPrimary: true,
                },
              ]
            : [],
          collaborationCount: 0,
          createdAt: now,
          updatedAt: now,
        };
        setBrands((prev) => [created, ...prev]);
        return created;
      }

      const created = await api.createBrand(
        accessToken,
        activeWorkspace.id,
        payload,
      );
      await refreshAll();
      return created;
    },
    [accessToken, activeWorkspace, isDemoMode, refreshAll],
  );

  const createCollaboration = useCallback(
    async (payload: {
      brandId: string;
      title: string;
      type: CollaborationType;
      platform: SocialPlatform;
      stage?: CollaborationStage;
      offeredAmount?: number;
      finalAmount?: number;
      barterValue?: number;
      notes?: string;
    }) => {
      if (isDemoMode || !accessToken || !activeWorkspace) {
        const brand = brands.find((b) => b.id === payload.brandId);
        const now = new Date().toISOString();
        const created: CollaborationDto = {
          id: `demo-deal-${Date.now()}`,
          workspaceId: activeWorkspace?.id || 'demo-ws-creator',
          brandId: payload.brandId,
          brand: brand
            ? {
                id: brand.id,
                name: brand.name,
                instagramHandle: brand.instagramHandle,
                category: brand.category,
              }
            : undefined,
          title: payload.title,
          type: payload.type,
          platform: payload.platform,
          stage: payload.stage || 'INQUIRY',
          offeredAmount: payload.offeredAmount ?? null,
          finalAmount: payload.finalAmount ?? null,
          barterValue: payload.barterValue ?? null,
          currency: activeWorkspace?.currency || 'INR',
          receivedAt: now,
          startDate: null,
          endDate: null,
          brief: null,
          notes: payload.notes || null,
          deliverables: [],
          deliverableCount: 0,
          createdAt: now,
          updatedAt: now,
        };
        setCollaborations((prev) => [created, ...prev]);
        return created;
      }

      const created = await api.createCollaboration(
        accessToken,
        activeWorkspace.id,
        payload,
      );
      await refreshAll();
      return created;
    },
    [accessToken, activeWorkspace, brands, isDemoMode, refreshAll],
  );

  const moveCollaborationStage = useCallback(
    async (collaborationId: string, stage: CollaborationStage) => {
      setCollaborations((prev) =>
        prev.map((c) => (c.id === collaborationId ? { ...c, stage } : c)),
      );
      if (!isDemoMode && accessToken && activeWorkspace) {
        await api.updateCollaborationStage(
          accessToken,
          activeWorkspace.id,
          collaborationId,
          stage,
        );
        await refreshAll();
      }
    },
    [accessToken, activeWorkspace, isDemoMode, refreshAll],
  );

  const addDeliverable = useCallback(
    async (
      collaborationId: string,
      payload: { title: string; type: DeliverableType; quantity?: number },
    ) => {
      if (isDemoMode || !accessToken || !activeWorkspace) {
        const newDel = {
          id: `del-${Date.now()}`,
          collaborationId,
          title: payload.title,
          type: payload.type,
          platform: 'INSTAGRAM' as SocialPlatform,
          quantity: payload.quantity ?? 1,
          scriptDeadline: null,
          shootDeadline: null,
          submissionDeadline: null,
          approvalDeadline: null,
          publishDeadline: null,
          completedAt: null,
          status: 'PENDING' as DeliverableStatus,
          draftUrl: null,
          liveUrl: null,
          brandFeedback: null,
          revisionCount: 0,
        };
        setCollaborations((prev) =>
          prev.map((c) =>
            c.id === collaborationId
              ? {
                  ...c,
                  deliverables: [...(c.deliverables || []), newDel],
                  deliverableCount: (c.deliverables?.length || 0) + 1,
                }
              : c,
          ),
        );
        return;
      }

      await api.addDeliverable(
        accessToken,
        activeWorkspace.id,
        collaborationId,
        payload,
      );
      await refreshAll();
    },
    [accessToken, activeWorkspace, isDemoMode, refreshAll],
  );

  const updateDeliverableStatus = useCallback(
    async (
      collaborationId: string,
      deliverableId: string,
      status: DeliverableStatus,
    ) => {
      setCollaborations((prev) =>
        prev.map((c) =>
          c.id === collaborationId
            ? {
                ...c,
                deliverables: (c.deliverables || []).map((d) =>
                  d.id === deliverableId ? { ...d, status } : d,
                ),
              }
            : c,
        ),
      );

      if (!isDemoMode && accessToken && activeWorkspace) {
        await api.updateDeliverableStatus(
          accessToken,
          activeWorkspace.id,
          collaborationId,
          deliverableId,
          status,
        );
        await refreshAll();
      }
    },
    [accessToken, activeWorkspace, isDemoMode, refreshAll],
  );

  const createPayment = useCallback(
    async (payload: {
      collaborationId: string;
      totalAmount: number;
      tdsAmount?: number;
      paymentTermsDay?: number;
      advanceAmount?: number;
      notes?: string;
    }) => {
      if (isDemoMode || !accessToken || !activeWorkspace) {
        const deal = collaborations.find((c) => c.id === payload.collaborationId);
        const tds = payload.tdsAmount ?? 0;
        const adv = payload.advanceAmount ?? 0;
        const net = Math.max(0, payload.totalAmount - tds);
        const out = Math.max(0, net - adv);
        const now = new Date().toISOString();
        const created: PaymentDto = {
          id: `demo-pay-${Date.now()}`,
          collaborationId: payload.collaborationId,
          collaborationTitle: deal?.title || 'Campaign',
          brandName: deal?.brand?.name || 'Brand',
          totalAmount: payload.totalAmount,
          tdsAmount: tds,
          gstAmount: 0,
          receivedAmount: adv,
          outstandingAmount: out,
          currency: activeWorkspace?.currency || 'INR',
          paymentTermsDay: payload.paymentTermsDay ?? 30,
          dueDate: new Date(
            Date.now() + (payload.paymentTermsDay ?? 30) * 86400000,
          ).toISOString(),
          status: out === 0 ? 'PAID' : adv > 0 ? 'PARTIALLY_PAID' : 'PENDING',
          notes: payload.notes || null,
          transactions:
            adv > 0
              ? [
                  {
                    id: `tx-${Date.now()}`,
                    paymentId: `demo-pay-${Date.now()}`,
                    amount: adv,
                    paidAt: now,
                    reference: 'Advance payment',
                    receiptUrl: null,
                  },
                ]
              : [],
          createdAt: now,
        };
        setPayments((prev) => [created, ...prev]);
        return;
      }

      await api.createPayment(accessToken, activeWorkspace.id, payload);
      await refreshAll();
    },
    [accessToken, activeWorkspace, collaborations, isDemoMode, refreshAll],
  );

  const recordTransaction = useCallback(
    async (
      paymentId: string,
      payload: { amount: number; reference?: string },
    ) => {
      if (isDemoMode || !accessToken || !activeWorkspace) {
        const now = new Date().toISOString();
        setPayments((prev) =>
          prev.map((p) => {
            if (p.id !== paymentId) return p;
            const nextReceived = p.receivedAmount + payload.amount;
            const net = Math.max(0, p.totalAmount - p.tdsAmount);
            const nextOut = Math.max(0, net - nextReceived);
            return {
              ...p,
              receivedAmount: nextReceived,
              outstandingAmount: nextOut,
              status: nextOut === 0 ? 'PAID' : 'PARTIALLY_PAID',
              transactions: [
                {
                  id: `tx-${Date.now()}`,
                  paymentId,
                  amount: payload.amount,
                  paidAt: now,
                  reference: payload.reference || null,
                  receiptUrl: null,
                },
                ...p.transactions,
              ],
            };
          }),
        );
        return;
      }

      await api.recordTransaction(
        accessToken,
        activeWorkspace.id,
        paymentId,
        payload,
      );
      await refreshAll();
    },
    [accessToken, activeWorkspace, isDemoMode, refreshAll],
  );

  const createInvoice = useCallback(
    async (payload: {
      collaborationId: string;
      dueDate: string;
      description: string;
      amount: number;
      tdsAmount?: number;
    }) => {
      if (isDemoMode || !accessToken || !activeWorkspace) {
        const deal = collaborations.find((c) => c.id === payload.collaborationId);
        const now = new Date().toISOString();
        const inv: InvoiceDto = {
          id: `demo-inv-${Date.now()}`,
          workspaceId: activeWorkspace?.id || 'demo-ws-creator',
          collaborationId: payload.collaborationId,
          collaborationTitle: deal?.title || 'Campaign',
          brandName: deal?.brand?.name || 'Brand',
          invoiceNumber: `INV-${new Date().getFullYear()}-${String(invoices.length + 1).padStart(4, '0')}`,
          subtotal: payload.amount,
          taxAmount: 0,
          tdsAmount: payload.tdsAmount ?? 0,
          totalAmount: Math.max(0, payload.amount - (payload.tdsAmount ?? 0)),
          currency: activeWorkspace?.currency || 'INR',
          issuedAt: now,
          dueDate: payload.dueDate,
          status: 'SENT',
          items: [
            {
              id: `item-${Date.now()}`,
              description: payload.description,
              quantity: 1,
              unitPrice: payload.amount,
              lineTotal: payload.amount,
            },
          ],
        };
        setInvoices((prev) => [inv, ...prev]);
        return;
      }

      await api.createInvoice(accessToken, activeWorkspace.id, {
        collaborationId: payload.collaborationId,
        dueDate: payload.dueDate,
        tdsAmount: payload.tdsAmount ?? 0,
        items: [
          {
            description: payload.description,
            quantity: 1,
            unitPrice: payload.amount,
          },
        ],
      });
      await refreshAll();
    },
    [accessToken, activeWorkspace, collaborations, invoices.length, isDemoMode, refreshAll],
  );

  const createFollowUp = useCallback(
    async (payload: {
      collaborationId: string;
      reason: string;
      notes?: string;
      scheduledAt: string;
    }) => {
      if (isDemoMode || !accessToken || !activeWorkspace) {
        const deal = collaborations.find((c) => c.id === payload.collaborationId);
        const created: FollowUpDto = {
          id: `demo-fu-${Date.now()}`,
          collaborationId: payload.collaborationId,
          collaborationTitle: deal?.title || 'Campaign',
          brandName: deal?.brand?.name || 'Brand',
          reason: payload.reason,
          notes: payload.notes || null,
          scheduledAt: payload.scheduledAt,
          status: 'PENDING',
        };
        setFollowUps((prev) => [created, ...prev]);
        setReminders((prev) => [
          {
            id: `demo-rem-${Date.now()}`,
            workspaceId: activeWorkspace?.id || 'demo-ws-creator',
            title: `Follow up with ${created.brandName}`,
            message: `${created.reason} (${created.collaborationTitle})`,
            scheduledAt: payload.scheduledAt,
            snoozedUntil: null,
            channel: 'IN_APP',
            status: 'SCHEDULED',
            isOverdue: new Date(payload.scheduledAt) < new Date(),
          },
          ...prev,
        ]);
        return;
      }

      await api.createFollowUp(accessToken, activeWorkspace.id, payload);
      await refreshAll();
    },
    [accessToken, activeWorkspace, collaborations, isDemoMode, refreshAll],
  );

  const completeFollowUp = useCallback(
    async (followUpId: string) => {
      setFollowUps((prev) =>
        prev.map((f) =>
          f.id === followUpId ? { ...f, status: 'COMPLETED' } : f,
        ),
      );
      if (!isDemoMode && accessToken && activeWorkspace) {
        await api.updateFollowUp(
          accessToken,
          activeWorkspace.id,
          followUpId,
          'COMPLETED',
        );
        await refreshAll();
      }
    },
    [accessToken, activeWorkspace, isDemoMode, refreshAll],
  );

  const snoozeReminder = useCallback(
    async (reminderId: string, minutes: number) => {
      const until = new Date(Date.now() + minutes * 60000).toISOString();
      setReminders((prev) =>
        prev.map((r) =>
          r.id === reminderId
            ? { ...r, status: 'SNOOZED', snoozedUntil: until, isOverdue: false }
            : r,
        ),
      );
      if (!isDemoMode && accessToken && activeWorkspace) {
        await api.snoozeReminder(
          accessToken,
          activeWorkspace.id,
          reminderId,
          minutes,
        );
        await refreshAll();
      }
    },
    [accessToken, activeWorkspace, isDemoMode, refreshAll],
  );

  const completeReminder = useCallback(
    async (reminderId: string) => {
      setReminders((prev) => prev.filter((r) => r.id !== reminderId));
      if (!isDemoMode && accessToken && activeWorkspace) {
        await api.completeReminder(accessToken, activeWorkspace.id, reminderId);
        await refreshAll();
      }
    },
    [accessToken, activeWorkspace, isDemoMode, refreshAll],
  );

  const createUsageRight = useCallback(
    async (payload: {
      collaborationId: string;
      type: UsageRightType;
      durationMonths: number;
      whitelisting?: boolean;
      renewalFee?: number;
    }) => {
      const start = new Date();
      const expiry = new Date(
        start.getTime() + payload.durationMonths * 30 * 86400000,
      );
      if (isDemoMode || !accessToken || !activeWorkspace) {
        const deal = collaborations.find((c) => c.id === payload.collaborationId);
        const days = payload.durationMonths * 30;
        const created: UsageRightDto = {
          id: `demo-ur-${Date.now()}`,
          collaborationId: payload.collaborationId,
          collaborationTitle: deal?.title || 'Campaign',
          brandName: deal?.brand?.name || 'Brand',
          type: payload.type,
          startDate: start.toISOString(),
          expiryDate: expiry.toISOString(),
          platforms: ['Instagram', 'Meta Ads'],
          whitelisting: payload.whitelisting ?? false,
          exclusivityDays: null,
          renewalFee: payload.renewalFee ?? null,
          daysUntilExpiry: days,
          expiringSoon: days <= 7,
        };
        setUsageRights((prev) => [created, ...prev]);
        return;
      }

      await api.createUsageRight(accessToken, activeWorkspace.id, {
        collaborationId: payload.collaborationId,
        type: payload.type,
        startDate: start.toISOString(),
        expiryDate: expiry.toISOString(),
        whitelisting: payload.whitelisting,
        renewalFee: payload.renewalFee,
      });
      await refreshAll();
    },
    [accessToken, activeWorkspace, collaborations, isDemoMode, refreshAll],
  );

  const createProduct = useCallback(
    async (payload: {
      name: string;
      category: ProductCategory;
      brandId?: string;
      estimatedValue?: number;
      trackingNumber?: string;
      postingObligation?: boolean;
    }) => {
      if (isDemoMode || !accessToken || !activeWorkspace) {
        const brand = brands.find((b) => b.id === payload.brandId);
        const created: ProductDto = {
          id: `demo-prod-${Date.now()}`,
          workspaceId: activeWorkspace?.id || 'demo-ws-creator',
          brandId: payload.brandId || null,
          brandName: brand?.name || null,
          collaborationId: null,
          name: payload.name,
          category: payload.category,
          estimatedValue: payload.estimatedValue ?? null,
          trackingNumber: payload.trackingNumber || null,
          expectedDeliveryDate: null,
          deliveredAt: null,
          postingObligation: payload.postingObligation ?? false,
          createdAt: new Date().toISOString(),
        };
        setProducts((prev) => [created, ...prev]);
        return;
      }

      await api.createProduct(accessToken, activeWorkspace.id, payload);
      await refreshAll();
    },
    [accessToken, activeWorkspace, brands, isDemoMode, refreshAll],
  );

  const toggleProductDelivered = useCallback(
    async (productId: string) => {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId
            ? { ...p, deliveredAt: p.deliveredAt ? null : new Date().toISOString() }
            : p,
        ),
      );
      if (!isDemoMode && accessToken && activeWorkspace) {
        await api.toggleProductDelivered(
          accessToken,
          activeWorkspace.id,
          productId,
        );
        await refreshAll();
      }
    },
    [accessToken, activeWorkspace, isDemoMode, refreshAll],
  );

  const askAssistant = useCallback(
    async (question: string): Promise<AiAnswerDto> => {
      if (!isDemoMode && accessToken && activeWorkspace) {
        return api.askAi(accessToken, activeWorkspace.id, question);
      }

      const q = question.toLowerCase();
      const currency = activeWorkspace?.currency || 'INR';
      if (q.includes('owe') || q.includes('payment') || q.includes('draft')) {
        const owed = payments.filter((p) => p.outstandingAmount > 0);
        const total = owed.reduce((s, p) => s + p.outstandingAmount, 0);
        const top = owed[0];
        return {
          question,
          answer: top
            ? `${owed.length} brands owe you ${formatCurrency(total, currency)} in total.`
            : 'No brands currently owe you money!',
          highlights: owed.map(
            (p) =>
              `${p.brandName} (${p.collaborationTitle}): ${formatCurrency(p.outstandingAmount, currency)}`,
          ),
          draftMessage: top
            ? `Hi ${top.brandName} team,\n\nFollowing up on the pending payout of ${formatCurrency(top.outstandingAmount, currency)} for "${top.collaborationTitle}". Could you share an update on the payment timeline?\n\nThanks so much!`
            : undefined,
        };
      }
      if (q.includes('usage') || q.includes('expir')) {
        return {
          question,
          answer: `You have ${usageRights.length} tracked usage right(s).`,
          highlights: usageRights.map(
            (u) => `${u.brandName}: expires in ${u.daysUntilExpiry}d`,
          ),
        };
      }
      return {
        question,
        answer: `You have ${collaborations.length} tracked deals and ${formatCurrency(
          payments.reduce((s, p) => s + p.receivedAmount, 0),
          currency,
        )} in cash received.`,
        highlights: [
          `Active deals: ${collaborations.length}`,
          `PR/Barter products tracked: ${products.length}`,
        ],
      };
    },
    [
      accessToken,
      activeWorkspace,
      collaborations.length,
      isDemoMode,
      payments,
      products.length,
      usageRights,
    ],
  );

  const analytics = useMemo<AnalyticsReportDto>(() => {
    if (remoteAnalytics) return remoteAnalytics;
    const paid = collaborations.filter((c) => (c.finalAmount ?? c.offeredAmount) !== null);
    const total = paid.reduce(
      (s, c) => s + (c.finalAmount ?? c.offeredAmount ?? 0),
      0,
    );
    const offered = collaborations.reduce(
      (s, c) => s + (c.offeredAmount && c.finalAmount ? c.offeredAmount : 0),
      0,
    );
    const negotiated = collaborations.reduce(
      (s, c) => s + (c.offeredAmount && c.finalAmount ? c.finalAmount : 0),
      0,
    );
    const uplift = Math.max(0, negotiated - offered);
    const prTotal = products.reduce((s, p) => s + (p.estimatedValue ?? 0), 0);
    return {
      averageDealValue: paid.length ? Math.round(total / paid.length) : 0,
      negotiationUpliftTotal: uplift,
      negotiationUpliftPercent: offered > 0 ? Math.round((uplift / offered) * 100) : 0,
      completedCampaigns: collaborations.filter((c) =>
        ['COMPLETED', 'PUBLISHED'].includes(c.stage),
      ).length,
      totalPrBarterValue: prTotal,
      byCollaborationType: [
        { type: 'PAID', count: paid.length, value: total },
      ],
      topBrands: brands.slice(0, 3).map((b) => ({
        brandId: b.id,
        brandName: b.name,
        dealCount: b.collaborationCount ?? 1,
        totalValue: collaborations
          .filter((c) => c.brandId === b.id)
          .reduce((s, c) => s + (c.finalAmount ?? c.offeredAmount ?? 0), 0),
      })),
      monthlyEarnings: [
        { month: 'Oct', amount: 18000 },
        { month: 'Nov', amount: 26500 },
        {
          month: 'Dec',
          amount: payments.reduce((s, p) => s + p.receivedAmount, 0),
        },
      ],
      paymentAgeing: {
        current: payments
          .filter((p) => p.status !== 'OVERDUE')
          .reduce((s, p) => s + p.outstandingAmount, 0),
        days1to15: payments
          .filter((p) => p.status === 'OVERDUE')
          .reduce((s, p) => s + p.outstandingAmount, 0),
        days16to30: 0,
        over30Days: 0,
      },
    };
  }, [remoteAnalytics, collaborations, products, brands, payments]);

  const calendarEvents = useMemo<CalendarEventDto[]>(() => {
    if (remoteCalendar) return remoteCalendar;
    const events: CalendarEventDto[] = [];
    for (const c of collaborations) {
      for (const d of c.deliverables || []) {
        if (d.status !== 'PUBLISHED' && (d.publishDeadline || d.submissionDeadline)) {
          events.push({
            id: `del-${d.id}`,
            kind: 'DELIVERABLE',
            title: d.title,
            subtitle: `${c.brand?.name || 'Brand'} · ${c.title}`,
            date: (d.publishDeadline || d.submissionDeadline)!,
            status: d.status,
          });
        }
      }
    }
    for (const p of payments) {
      if (p.status !== 'PAID' && p.dueDate) {
        events.push({
          id: `pay-${p.id}`,
          kind: 'PAYMENT',
          title: `Payment due · ${p.brandName}`,
          subtitle: `${p.collaborationTitle} (${p.currency} ${p.outstandingAmount} owed)`,
          date: p.dueDate,
          status: p.status,
          urgent: p.status === 'OVERDUE',
        });
      }
    }
    for (const f of followUps) {
      if (f.status !== 'COMPLETED') {
        events.push({
          id: `fu-${f.id}`,
          kind: 'FOLLOW_UP',
          title: `Follow-up · ${f.brandName}`,
          subtitle: f.reason,
          date: f.scheduledAt,
          status: f.status,
          urgent: new Date(f.scheduledAt) < new Date(),
        });
      }
    }
    for (const u of usageRights) {
      events.push({
        id: `ur-${u.id}`,
        kind: 'USAGE_EXPIRY',
        title: `Usage rights expire · ${u.brandName}`,
        subtitle: `${u.collaborationTitle} (${u.type.replace(/_/g, ' ')})`,
        date: u.expiryDate,
        status: u.type,
        urgent: u.expiringSoon,
      });
    }
    return events.sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );
  }, [remoteCalendar, collaborations, payments, followUps, usageRights]);

  const dashboard = useMemo(
    () =>
      remoteDashboard ?? computeDemoDashboard(brands, collaborations, payments),
    [remoteDashboard, brands, collaborations, payments],
  );

  const financeSummary = useMemo<FinanceSummaryDto>(() => {
    if (remoteFinance) return remoteFinance;
    const receivedRevenue = payments.reduce((s, p) => s + p.receivedAmount, 0);
    const outstandingRevenue = payments.reduce(
      (s, p) => s + p.outstandingAmount,
      0,
    );
    const overdue = payments.filter(
      (p) => p.status === 'OVERDUE' && p.outstandingAmount > 0,
    );
    return {
      bookedRevenue: dashboard.bookedRevenue,
      receivedRevenue,
      outstandingRevenue,
      monthlyRevenue: receivedRevenue,
      overdueAmount: overdue.reduce((s, p) => s + p.outstandingAmount, 0),
      barterValue: dashboard.barterValue,
      overdueCount: overdue.length,
    };
  }, [remoteFinance, payments, dashboard]);

  const value = useMemo<CrmContextValue>(
    () => ({
      brands,
      collaborations,
      payments,
      invoices,
      followUps,
      reminders,
      usageRights,
      products,
      calendarEvents,
      financeSummary,
      analytics,
      dashboard,
      loading,
      refreshAll,
      createBrand,
      createCollaboration,
      moveCollaborationStage,
      addDeliverable,
      updateDeliverableStatus,
      createPayment,
      recordTransaction,
      createInvoice,
      createFollowUp,
      completeFollowUp,
      snoozeReminder,
      completeReminder,
      createUsageRight,
      createProduct,
      toggleProductDelivered,
      askAssistant,
    }),
    [
      brands,
      collaborations,
      payments,
      invoices,
      followUps,
      reminders,
      usageRights,
      products,
      calendarEvents,
      financeSummary,
      analytics,
      dashboard,
      loading,
      refreshAll,
      createBrand,
      createCollaboration,
      moveCollaborationStage,
      addDeliverable,
      updateDeliverableStatus,
      createPayment,
      recordTransaction,
      createInvoice,
      createFollowUp,
      completeFollowUp,
      snoozeReminder,
      completeReminder,
      createUsageRight,
      createProduct,
      toggleProductDelivered,
      askAssistant,
    ],
  );

  return <CrmContext.Provider value={value}>{children}</CrmContext.Provider>;
}

export function useCrm() {
  const ctx = useContext(CrmContext);
  if (!ctx) throw new Error('useCrm must be used inside CrmProvider');
  return ctx;
}
