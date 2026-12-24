import {
  AiAnswerDto,
  AnalyticsReportDto,
  AuthResponseDto,
  BrandDto,
  CalendarEventDto,
  CollaborationDto,
  CollaborationStage,
  CollaborationType,
  DashboardSummaryDto,
  DeliverableDto,
  DeliverableStatus,
  DeliverableType,
  FinanceSummaryDto,
  FollowUpDto,
  FollowUpStatus,
  InvoiceDto,
  InvoiceStatus,
  PaymentDto,
  ProductCategory,
  ProductDto,
  ReminderDto,
  SocialPlatform,
  UsageRightDto,
  UsageRightType,
  WorkspaceSummaryDto,
  WorkspaceType,
} from '@creator-desk/shared';

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api/v1';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(
  path: string,
  options: RequestInit & { token?: string } = {},
): Promise<T> {
  const { token, headers, ...rest } = options;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(headers || {}),
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = Array.isArray(data?.message)
      ? data.message.join(', ')
      : data?.message || `Request failed (${response.status})`;
    throw new ApiError(response.status, message);
  }

  return data as T;
}

export const api = {
  register(payload: {
    name: string;
    email: string;
    password: string;
    workspaceName?: string;
    workspaceType?: WorkspaceType;
  }) {
    return request<AuthResponseDto>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }) {
    return request<AuthResponseDto>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  refresh(refreshToken: string) {
    return request<{ accessToken: string; refreshToken: string }>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
  },

  logout(refreshToken: string) {
    return request<{ success: boolean }>('/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
  },

  me(token: string) {
    return request<{
      user: AuthResponseDto['user'];
      workspaces: WorkspaceSummaryDto[];
    }>('/auth/me', { token });
  },

  createWorkspace(
    token: string,
    payload: { name: string; type: WorkspaceType },
  ) {
    return request<WorkspaceSummaryDto>('/workspaces', {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    });
  },

  // --- Phase 2: Dashboard ---
  getDashboard(token: string, workspaceId: string) {
    return request<DashboardSummaryDto>(
      `/workspaces/${workspaceId}/dashboard`,
      { token },
    );
  },

  // --- Phase 2: Brands CRM ---
  listBrands(token: string, workspaceId: string, search?: string) {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    return request<BrandDto[]>(`/workspaces/${workspaceId}/brands${qs}`, {
      token,
    });
  },

  createBrand(
    token: string,
    workspaceId: string,
    payload: {
      name: string;
      category?: string;
      instagramHandle?: string;
      agencyName?: string;
      contactName?: string;
      contactEmail?: string;
      notes?: string;
    },
  ) {
    return request<BrandDto>(`/workspaces/${workspaceId}/brands`, {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    });
  },

  // --- Phase 2: Collaborations & Deliverables ---
  listCollaborations(
    token: string,
    workspaceId: string,
    stage?: CollaborationStage,
  ) {
    const qs = stage ? `?stage=${encodeURIComponent(stage)}` : '';
    return request<CollaborationDto[]>(
      `/workspaces/${workspaceId}/collaborations${qs}`,
      { token },
    );
  },

  createCollaboration(
    token: string,
    workspaceId: string,
    payload: {
      brandId: string;
      title: string;
      type: CollaborationType;
      platform: SocialPlatform;
      stage?: CollaborationStage;
      offeredAmount?: number;
      finalAmount?: number;
      barterValue?: number;
      notes?: string;
    },
  ) {
    return request<CollaborationDto>(
      `/workspaces/${workspaceId}/collaborations`,
      {
        method: 'POST',
        token,
        body: JSON.stringify(payload),
      },
    );
  },

  updateCollaborationStage(
    token: string,
    workspaceId: string,
    collaborationId: string,
    stage: CollaborationStage,
  ) {
    return request<CollaborationDto>(
      `/workspaces/${workspaceId}/collaborations/${collaborationId}`,
      {
        method: 'PATCH',
        token,
        body: JSON.stringify({ stage }),
      },
    );
  },

  addDeliverable(
    token: string,
    workspaceId: string,
    collaborationId: string,
    payload: {
      title: string;
      type: DeliverableType;
      platform?: SocialPlatform;
      quantity?: number;
      publishDeadline?: string;
    },
  ) {
    return request<DeliverableDto>(
      `/workspaces/${workspaceId}/collaborations/${collaborationId}/deliverables`,
      {
        method: 'POST',
        token,
        body: JSON.stringify(payload),
      },
    );
  },

  updateDeliverableStatus(
    token: string,
    workspaceId: string,
    collaborationId: string,
    deliverableId: string,
    status: DeliverableStatus,
  ) {
    return request<DeliverableDto>(
      `/workspaces/${workspaceId}/collaborations/${collaborationId}/deliverables/${deliverableId}`,
      {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status }),
      },
    );
  },

  // --- Phase 3: Finance (Payments & Invoices) ---
  getFinanceSummary(token: string, workspaceId: string) {
    return request<FinanceSummaryDto>(
      `/workspaces/${workspaceId}/finance/summary`,
      { token },
    );
  },

  listPayments(token: string, workspaceId: string) {
    return request<PaymentDto[]>(`/workspaces/${workspaceId}/payments`, {
      token,
    });
  },

  createPayment(
    token: string,
    workspaceId: string,
    payload: {
      collaborationId: string;
      totalAmount: number;
      tdsAmount?: number;
      paymentTermsDay?: number;
      advanceAmount?: number;
      notes?: string;
    },
  ) {
    return request<PaymentDto>(`/workspaces/${workspaceId}/payments`, {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    });
  },

  recordTransaction(
    token: string,
    workspaceId: string,
    paymentId: string,
    payload: { amount: number; reference?: string },
  ) {
    return request<PaymentDto>(
      `/workspaces/${workspaceId}/payments/${paymentId}/transactions`,
      {
        method: 'POST',
        token,
        body: JSON.stringify(payload),
      },
    );
  },

  listInvoices(token: string, workspaceId: string) {
    return request<InvoiceDto[]>(`/workspaces/${workspaceId}/invoices`, {
      token,
    });
  },

  createInvoice(
    token: string,
    workspaceId: string,
    payload: {
      collaborationId: string;
      dueDate: string;
      taxAmount?: number;
      tdsAmount?: number;
      items: Array<{ description: string; quantity?: number; unitPrice: number }>;
    },
  ) {
    return request<InvoiceDto>(`/workspaces/${workspaceId}/invoices`, {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    });
  },

  updateInvoiceStatus(
    token: string,
    workspaceId: string,
    invoiceId: string,
    status: InvoiceStatus,
  ) {
    return request<InvoiceDto>(
      `/workspaces/${workspaceId}/invoices/${invoiceId}/status`,
      {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status }),
      },
    );
  },

  // --- Phase 4: Workflow (Calendar, Reminders, Follow-ups, Usage Rights) ---
  getCalendar(token: string, workspaceId: string) {
    return request<CalendarEventDto[]>(
      `/workspaces/${workspaceId}/calendar`,
      { token },
    );
  },

  listFollowUps(token: string, workspaceId: string) {
    return request<FollowUpDto[]>(`/workspaces/${workspaceId}/follow-ups`, {
      token,
    });
  },

  createFollowUp(
    token: string,
    workspaceId: string,
    payload: {
      collaborationId: string;
      reason: string;
      notes?: string;
      scheduledAt: string;
    },
  ) {
    return request<FollowUpDto>(`/workspaces/${workspaceId}/follow-ups`, {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    });
  },

  updateFollowUp(
    token: string,
    workspaceId: string,
    followUpId: string,
    status: FollowUpStatus,
  ) {
    return request<FollowUpDto>(
      `/workspaces/${workspaceId}/follow-ups/${followUpId}`,
      {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status }),
      },
    );
  },

  listReminders(token: string, workspaceId: string) {
    return request<ReminderDto[]>(`/workspaces/${workspaceId}/reminders`, {
      token,
    });
  },

  snoozeReminder(
    token: string,
    workspaceId: string,
    reminderId: string,
    minutes: number,
  ) {
    return request<ReminderDto>(
      `/workspaces/${workspaceId}/reminders/${reminderId}/snooze`,
      {
        method: 'POST',
        token,
        body: JSON.stringify({ minutes }),
      },
    );
  },

  completeReminder(token: string, workspaceId: string, reminderId: string) {
    return request<{ success: boolean }>(
      `/workspaces/${workspaceId}/reminders/${reminderId}/complete`,
      { method: 'POST', token },
    );
  },

  listUsageRights(token: string, workspaceId: string) {
    return request<UsageRightDto[]>(
      `/workspaces/${workspaceId}/usage-rights`,
      { token },
    );
  },

  createUsageRight(
    token: string,
    workspaceId: string,
    payload: {
      collaborationId: string;
      type: UsageRightType;
      startDate: string;
      expiryDate: string;
      platforms?: string[];
      whitelisting?: boolean;
      renewalFee?: number;
    },
  ) {
    return request<UsageRightDto>(`/workspaces/${workspaceId}/usage-rights`, {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    });
  },

  // --- Phase 5: PR & Barter, Analytics & AI Assistant ---
  listProducts(token: string, workspaceId: string) {
    return request<ProductDto[]>(`/workspaces/${workspaceId}/products`, {
      token,
    });
  },

  createProduct(
    token: string,
    workspaceId: string,
    payload: {
      name: string;
      category: ProductCategory;
      brandId?: string;
      estimatedValue?: number;
      trackingNumber?: string;
      postingObligation?: boolean;
    },
  ) {
    return request<ProductDto>(`/workspaces/${workspaceId}/products`, {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    });
  },

  toggleProductDelivered(
    token: string,
    workspaceId: string,
    productId: string,
  ) {
    return request<{ id: string; deliveredAt: string | null }>(
      `/workspaces/${workspaceId}/products/${productId}/deliver`,
      { method: 'PATCH', token },
    );
  },

  getAnalytics(token: string, workspaceId: string) {
    return request<AnalyticsReportDto>(
      `/workspaces/${workspaceId}/analytics`,
      { token },
    );
  },

  askAi(token: string, workspaceId: string, question: string) {
    return request<AiAnswerDto>(`/workspaces/${workspaceId}/ai/ask`, {
      method: 'POST',
      token,
      body: JSON.stringify({ question }),
    });
  },
};
