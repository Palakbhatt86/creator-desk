export type WorkspaceType = 'CREATOR' | 'AGENCY';

export type WorkspaceRole =
  | 'OWNER'
  | 'ADMIN'
  | 'MANAGER'
  | 'EDITOR'
  | 'FINANCE'
  | 'VIEWER';

export type SocialPlatform =
  | 'INSTAGRAM'
  | 'YOUTUBE'
  | 'TIKTOK'
  | 'LINKEDIN'
  | 'X'
  | 'OTHER';

export type BrandRelationshipStatus =
  | 'PROSPECT'
  | 'ACTIVE'
  | 'PAST'
  | 'DO_NOT_WORK';

export type CollaborationType = 'PAID' | 'BARTER' | 'PR' | 'UGC' | 'AFFILIATE';

export type CollaborationStage =
  | 'INQUIRY'
  | 'NEGOTIATION'
  | 'CONFIRMED'
  | 'IN_PROGRESS'
  | 'DRAFT_SUBMITTED'
  | 'APPROVAL'
  | 'PUBLISHED'
  | 'PAYMENT_PENDING'
  | 'COMPLETED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'ON_HOLD';

export type DeliverableType =
  | 'INSTAGRAM_REEL'
  | 'INSTAGRAM_STORY'
  | 'INSTAGRAM_POST'
  | 'YOUTUBE_VIDEO'
  | 'YOUTUBE_SHORTS'
  | 'UGC_VIDEO'
  | 'RAW_FOOTAGE'
  | 'PRODUCT_PHOTOGRAPHY'
  | 'OTHER';

export type DeliverableStatus =
  | 'PENDING'
  | 'SCRIPTING'
  | 'SHOOTING'
  | 'EDITING'
  | 'DRAFT_SUBMITTED'
  | 'REVISION_REQUESTED'
  | 'APPROVED'
  | 'PUBLISHED';

export type PaymentStatus =
  | 'NOT_INVOICED'
  | 'INVOICE_SENT'
  | 'PENDING'
  | 'PARTIALLY_PAID'
  | 'PAID'
  | 'OVERDUE';

export type InvoiceStatus =
  | 'DRAFT'
  | 'SENT'
  | 'PARTIALLY_PAID'
  | 'PAID'
  | 'OVERDUE'
  | 'CANCELLED';

export interface PaymentTransactionDto {
  id: string;
  paymentId: string;
  amount: number;
  paidAt: string;
  reference: string | null;
  receiptUrl: string | null;
}

export interface PaymentDto {
  id: string;
  collaborationId: string;
  collaborationTitle: string;
  brandName: string;
  totalAmount: number;
  tdsAmount: number;
  gstAmount: number;
  receivedAmount: number;
  outstandingAmount: number;
  currency: string;
  paymentTermsDay: number | null;
  dueDate: string | null;
  status: PaymentStatus;
  notes: string | null;
  transactions: PaymentTransactionDto[];
  createdAt: string;
}

export interface InvoiceItemDto {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface InvoiceDto {
  id: string;
  workspaceId: string;
  collaborationId: string;
  collaborationTitle: string;
  brandName: string;
  invoiceNumber: string;
  subtotal: number;
  taxAmount: number;
  tdsAmount: number;
  totalAmount: number;
  currency: string;
  issuedAt: string;
  dueDate: string;
  status: InvoiceStatus;
  items: InvoiceItemDto[];
}

export interface FinanceSummaryDto {
  bookedRevenue: number;
  receivedRevenue: number;
  outstandingRevenue: number;
  monthlyRevenue: number;
  overdueAmount: number;
  barterValue: number;
  overdueCount: number;
}

export type FollowUpStatus = 'PENDING' | 'COMPLETED' | 'SNOOZED' | 'CANCELLED';

export type ReminderChannel = 'IN_APP' | 'PUSH' | 'EMAIL' | 'CALENDAR';

export type ReminderStatus =
  | 'SCHEDULED'
  | 'SENT'
  | 'SNOOZED'
  | 'DISMISSED'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED';

export type UsageRightType = 'ORGANIC' | 'PAID_ADS' | 'WHITELISTING' | 'BOTH';

export interface FollowUpDto {
  id: string;
  collaborationId: string;
  collaborationTitle: string;
  brandName: string;
  reason: string;
  notes: string | null;
  scheduledAt: string;
  status: FollowUpStatus;
}

export interface ReminderDto {
  id: string;
  workspaceId: string;
  title: string;
  message: string | null;
  scheduledAt: string;
  snoozedUntil: string | null;
  channel: ReminderChannel;
  status: ReminderStatus;
  isOverdue: boolean;
}

export interface UsageRightDto {
  id: string;
  collaborationId: string;
  collaborationTitle: string;
  brandName: string;
  type: UsageRightType;
  startDate: string;
  expiryDate: string;
  platforms: string[];
  whitelisting: boolean;
  exclusivityDays: number | null;
  renewalFee: number | null;
  daysUntilExpiry: number;
  expiringSoon: boolean;
}

export interface CalendarEventDto {
  id: string;
  kind: 'DELIVERABLE' | 'PAYMENT' | 'FOLLOW_UP' | 'USAGE_EXPIRY';
  title: string;
  subtitle: string;
  date: string;
  status: string;
  urgent?: boolean;
}

export type ProductCategory = 'PR_PACKAGE' | 'GIFTED' | 'BARTER';

export interface ProductDto {
  id: string;
  workspaceId: string;
  brandId: string | null;
  brandName: string | null;
  collaborationId: string | null;
  name: string;
  category: ProductCategory;
  estimatedValue: number | null;
  trackingNumber: string | null;
  expectedDeliveryDate: string | null;
  deliveredAt: string | null;
  postingObligation: boolean;
  trackerMeta?: Record<string, unknown> | null;
  createdAt: string;
}

export interface AnalyticsReportDto {
  averageDealValue: number;
  negotiationUpliftTotal: number;
  negotiationUpliftPercent: number;
  completedCampaigns: number;
  totalPrBarterValue: number;
  byCollaborationType: Array<{
    type: CollaborationType;
    count: number;
    value: number;
  }>;
  topBrands: Array<{
    brandId: string;
    brandName: string;
    dealCount: number;
    totalValue: number;
  }>;
  monthlyEarnings: Array<{
    month: string;
    amount: number;
  }>;
  paymentAgeing: {
    current: number;
    days1to15: number;
    days16to30: number;
    over30Days: number;
  };
}

export interface AiAnswerDto {
  question: string;
  answer: string;
  highlights: string[];
  draftMessage?: string;
}

export interface AuthUserDto {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

export interface WorkspaceSummaryDto {
  id: string;
  name: string;
  slug: string;
  type: WorkspaceType;
  role: WorkspaceRole;
  currency: string;
  timezone: string;
}

export interface AuthResponseDto {
  user: AuthUserDto;
  workspaces: WorkspaceSummaryDto[];
  accessToken: string;
  refreshToken: string;
}

export interface BrandContactDto {
  id: string;
  brandId: string;
  name: string;
  role: string | null;
  email: string | null;
  phone: string | null;
  instagram: string | null;
  isPrimary: boolean;
}

export interface BrandDto {
  id: string;
  workspaceId: string;
  name: string;
  logoUrl: string | null;
  category: string | null;
  website: string | null;
  instagramHandle: string | null;
  agencyName: string | null;
  relationshipStatus: BrandRelationshipStatus;
  notes: string | null;
  contacts: BrandContactDto[];
  collaborationCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface DeliverableDto {
  id: string;
  collaborationId: string;
  title: string;
  type: DeliverableType;
  platform: SocialPlatform;
  quantity: number;
  scriptDeadline: string | null;
  shootDeadline: string | null;
  submissionDeadline: string | null;
  approvalDeadline: string | null;
  publishDeadline: string | null;
  completedAt: string | null;
  status: DeliverableStatus;
  draftUrl: string | null;
  liveUrl: string | null;
  brandFeedback: string | null;
  revisionCount: number;
}

export interface CollaborationDto {
  id: string;
  workspaceId: string;
  brandId: string;
  brand?: {
    id: string;
    name: string;
    instagramHandle: string | null;
    category: string | null;
  };
  title: string;
  type: CollaborationType;
  platform: SocialPlatform;
  stage: CollaborationStage;
  offeredAmount: number | null;
  finalAmount: number | null;
  barterValue: number | null;
  currency: string;
  receivedAt: string | null;
  startDate: string | null;
  endDate: string | null;
  brief: string | null;
  notes: string | null;
  collabCode?: string | null;
  trackerMeta?: Record<string, unknown> | null;
  deliverables?: DeliverableDto[];
  deliverableCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardSummaryDto {
  activeDeals: number;
  totalDeals: number;
  totalBrands: number;
  pendingDeliverables: number;
  bookedRevenue: number;
  receivedRevenue: number;
  pendingPayments: number;
  monthlyEarnings: number;
  barterValue: number;
  pipelineCounts: Record<string, number>;
  upcomingDeliverables: Array<{
    id: string;
    title: string;
    type: DeliverableType;
    status: DeliverableStatus;
    publishDeadline: string | null;
    submissionDeadline: string | null;
    collaborationId: string;
    collaborationTitle: string;
    brandName: string;
  }>;
  recentActivity: Array<{
    id: string;
    entityType: string;
    entityId: string;
    action: string;
    createdAt: string;
  }>;
}

export const PIPELINE_STAGES: Array<{
  key: CollaborationStage;
  label: string;
  shortLabel: string;
}> = [
  { key: 'INQUIRY', label: 'New Inquiry', shortLabel: 'Inquiry' },
  { key: 'NEGOTIATION', label: 'Negotiation', shortLabel: 'Negotiating' },
  { key: 'CONFIRMED', label: 'Confirmed', shortLabel: 'Confirmed' },
  { key: 'IN_PROGRESS', label: 'In Progress', shortLabel: 'Creating' },
  { key: 'DRAFT_SUBMITTED', label: 'Draft Submitted', shortLabel: 'Draft Sent' },
  { key: 'APPROVAL', label: 'Brand Approval', shortLabel: 'Approval' },
  { key: 'PUBLISHED', label: 'Published', shortLabel: 'Published' },
  { key: 'PAYMENT_PENDING', label: 'Payment Pending', shortLabel: 'Pay Due' },
  { key: 'COMPLETED', label: 'Completed', shortLabel: 'Closed' },
];

export const DELIVERABLE_TYPE_LABELS: Record<DeliverableType, string> = {
  INSTAGRAM_REEL: 'Instagram Reel',
  INSTAGRAM_STORY: 'Instagram Story',
  INSTAGRAM_POST: 'Instagram Post',
  YOUTUBE_VIDEO: 'YouTube Video',
  YOUTUBE_SHORTS: 'YouTube Shorts',
  UGC_VIDEO: 'UGC Video',
  RAW_FOOTAGE: 'Raw Footage',
  PRODUCT_PHOTOGRAPHY: 'Product Photos',
  OTHER: 'Other',
};

export function formatCurrency(amount: number, currency = 'INR'): string {
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}
