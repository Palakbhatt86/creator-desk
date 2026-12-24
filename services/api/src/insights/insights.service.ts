import { Injectable, NotFoundException } from '@nestjs/common';
import {
  CollaborationStage,
  CollaborationType,
  DeliverableStatus,
  PaymentStatus,
} from '@creator-desk/database';
import {
  AiAnswerDto,
  AnalyticsReportDto,
  formatCurrency,
  ProductDto,
} from '@creator-desk/shared';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/insights.dto';

@Injectable()
export class InsightsService {
  constructor(private readonly prisma: PrismaService) {}

  // =========================================================================
  // PR & BARTER PRODUCTS TRACKER
  // =========================================================================

  async listProducts(workspaceId: string): Promise<ProductDto[]> {
    const items = await this.prisma.product.findMany({
      where: { workspaceId },
      include: { brand: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });

    return items.map((p) => ({
      id: p.id,
      workspaceId: p.workspaceId,
      brandId: p.brandId,
      brandName: p.brand?.name ?? null,
      collaborationId: p.collaborationId,
      name: p.name,
      category: p.category,
      estimatedValue: p.estimatedValue ? Number(p.estimatedValue) : null,
      trackingNumber: p.trackingNumber,
      expectedDeliveryDate: p.expectedDeliveryDate
        ? p.expectedDeliveryDate.toISOString()
        : null,
      deliveredAt: p.deliveredAt ? p.deliveredAt.toISOString() : null,
      postingObligation: p.postingObligation,
      trackerMeta: p.trackerMeta as Record<string, unknown> | null,
      createdAt: p.createdAt.toISOString(),
    }));
  }

  async createProduct(
    workspaceId: string,
    userId: string,
    dto: CreateProductDto,
  ): Promise<ProductDto> {
    const created = await this.prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          workspaceId,
          brandId: dto.brandId,
          collaborationId: dto.collaborationId,
          name: dto.name.trim(),
          category: dto.category,
          estimatedValue: dto.estimatedValue,
          trackingNumber: dto.trackingNumber?.trim(),
          expectedDeliveryDate: dto.expectedDeliveryDate
            ? new Date(dto.expectedDeliveryDate)
            : undefined,
          postingObligation: dto.postingObligation ?? false,
          trackerMeta: dto.trackerMeta as any,
        },
        include: { brand: { select: { name: true } } },
      });

      await tx.activityLog.create({
        data: {
          workspaceId,
          userId,
          entityType: 'PRODUCT',
          entityId: product.id,
          action: `Logged ${dto.category.replace(/_/g, ' ')}: "${product.name}"`,
        },
      });

      return product;
    });

    return {
      id: created.id,
      workspaceId: created.workspaceId,
      brandId: created.brandId,
      brandName: created.brand?.name ?? null,
      collaborationId: created.collaborationId,
      name: created.name,
      category: created.category,
      estimatedValue: created.estimatedValue
        ? Number(created.estimatedValue)
        : null,
      trackingNumber: created.trackingNumber,
      expectedDeliveryDate: created.expectedDeliveryDate
        ? created.expectedDeliveryDate.toISOString()
        : null,
      deliveredAt: created.deliveredAt ? created.deliveredAt.toISOString() : null,
      postingObligation: created.postingObligation,
      trackerMeta: created.trackerMeta as Record<string, unknown> | null,
      createdAt: created.createdAt.toISOString(),
    };
  }

  async markProductDelivered(workspaceId: string, productId: string) {
    const existing = await this.prisma.product.findFirst({
      where: { id: productId, workspaceId },
    });
    if (!existing) {
      throw new NotFoundException('Product not found');
    }

    const updated = await this.prisma.product.update({
      where: { id: productId },
      data: { deliveredAt: existing.deliveredAt ? null : new Date() },
      include: { brand: { select: { name: true } } },
    });

    return {
      id: updated.id,
      deliveredAt: updated.deliveredAt ? updated.deliveredAt.toISOString() : null,
    };
  }

  // =========================================================================
  // ANALYTICS & REPORTS
  // =========================================================================

  async getAnalytics(workspaceId: string): Promise<AnalyticsReportDto> {
    const [collaborations, payments, products] = await Promise.all([
      this.prisma.collaboration.findMany({
        where: { workspaceId, deletedAt: null },
        include: { brand: { select: { id: true, name: true } } },
      }),
      this.prisma.payment.findMany({
        where: { collaboration: { workspaceId, deletedAt: null } },
        include: { transactions: true },
      }),
      this.prisma.product.findMany({
        where: { workspaceId },
        select: { estimatedValue: true },
      }),
    ]);

    const paidDeals = collaborations.filter(
      (c) => (c.finalAmount ?? c.offeredAmount) !== null,
    );
    const totalDealSum = paidDeals.reduce(
      (sum, c) => sum + Number(c.finalAmount ?? c.offeredAmount ?? 0),
      0,
    );
    const averageDealValue =
      paidDeals.length > 0 ? Math.round(totalDealSum / paidDeals.length) : 0;

    let offeredSum = 0;
    let negotiatedSum = 0;
    for (const c of collaborations) {
      if (c.offeredAmount && c.finalAmount) {
        offeredSum += Number(c.offeredAmount);
        negotiatedSum += Number(c.finalAmount);
      }
    }
    const negotiationUpliftTotal = Math.max(0, negotiatedSum - offeredSum);
    const negotiationUpliftPercent =
      offeredSum > 0
        ? Math.round((negotiationUpliftTotal / offeredSum) * 100)
        : 0;

    const completedCampaigns = collaborations.filter(
      (c) =>
        c.stage === CollaborationStage.COMPLETED ||
        c.stage === CollaborationStage.PUBLISHED,
    ).length;

    const barterDealsValue = collaborations.reduce(
      (sum, c) => sum + Number(c.barterValue ?? 0),
      0,
    );
    const prProductsValue = products.reduce(
      (sum, p) => sum + Number(p.estimatedValue ?? 0),
      0,
    );
    const totalPrBarterValue = barterDealsValue + prProductsValue;

    // Breakdown by collaboration type
    const typeMap = new Map<
      CollaborationType,
      { count: number; value: number }
    >();
    for (const c of collaborations) {
      const entry = typeMap.get(c.type) ?? { count: 0, value: 0 };
      entry.count += 1;
      entry.value += Number(c.finalAmount ?? c.offeredAmount ?? c.barterValue ?? 0);
      typeMap.set(c.type, entry);
    }
    const byCollaborationType = Array.from(typeMap.entries()).map(
      ([type, stats]) => ({ type, ...stats }),
    );

    // Top profitable brands
    const brandMap = new Map<
      string,
      { brandId: string; brandName: string; dealCount: number; totalValue: number }
    >();
    for (const c of collaborations) {
      const entry = brandMap.get(c.brandId) ?? {
        brandId: c.brand.id,
        brandName: c.brand.name,
        dealCount: 0,
        totalValue: 0,
      };
      entry.dealCount += 1;
      entry.totalValue += Number(c.finalAmount ?? c.offeredAmount ?? 0);
      brandMap.set(c.brandId, entry);
    }
    const topBrands = Array.from(brandMap.values())
      .sort((a, b) => b.totalValue - a.totalValue)
      .slice(0, 5);

    // Last 6 months earnings from confirmed transactions
    const now = new Date();
    const monthlyEarnings: Array<{ month: string; amount: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const next = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      let amount = 0;
      for (const p of payments) {
        for (const tx of p.transactions) {
          if (tx.paidAt >= d && tx.paidAt < next) {
            amount += Number(tx.amount);
          }
        }
      }
      monthlyEarnings.push({
        month: d.toLocaleDateString('en-US', { month: 'short' }),
        amount,
      });
    }

    // Payment ageing buckets
    const paymentAgeing = {
      current: 0,
      days1to15: 0,
      days16to30: 0,
      over30Days: 0,
    };
    for (const p of payments) {
      const net = Math.max(0, Number(p.totalAmount) - Number(p.tdsAmount));
      const received = p.transactions.reduce((s, t) => s + Number(t.amount), 0);
      const outstanding = Math.max(0, net - received);
      if (outstanding <= 0) continue;

      if (!p.dueDate || p.dueDate >= now) {
        paymentAgeing.current += outstanding;
      } else {
        const overdueDays = Math.ceil(
          (now.getTime() - p.dueDate.getTime()) / (24 * 60 * 60 * 1000),
        );
        if (overdueDays <= 15) paymentAgeing.days1to15 += outstanding;
        else if (overdueDays <= 30) paymentAgeing.days16to30 += outstanding;
        else paymentAgeing.over30Days += outstanding;
      }
    }

    return {
      averageDealValue,
      negotiationUpliftTotal,
      negotiationUpliftPercent,
      completedCampaigns,
      totalPrBarterValue,
      byCollaborationType,
      topBrands,
      monthlyEarnings,
      paymentAgeing,
    };
  }

  // =========================================================================
  // WORKSPACE-SCOPED AI CREATOR ASSISTANT
  // =========================================================================

  async askAssistant(
    workspaceId: string,
    question: string,
  ): Promise<AiAnswerDto> {
    const q = question.trim().toLowerCase();
    const workspace = await this.prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: { currency: true, name: true },
    });
    const currency = workspace?.currency || 'INR';

    // 1. Overdue / owed payments or draft payment follow-up
    if (
      q.includes('owe') ||
      q.includes('unpaid') ||
      q.includes('payment') ||
      q.includes('draft') ||
      q.includes('follow-up') ||
      q.includes('follow up')
    ) {
      const payments = await this.prisma.payment.findMany({
        where: {
          status: { not: PaymentStatus.PAID },
          collaboration: { workspaceId, deletedAt: null },
        },
        include: {
          collaboration: {
            select: { title: true, brand: { select: { name: true } } },
          },
          transactions: true,
        },
        orderBy: { dueDate: 'asc' },
      });

      const pending = payments
        .map((p) => {
          const net = Math.max(0, Number(p.totalAmount) - Number(p.tdsAmount));
          const rec = p.transactions.reduce((s, t) => s + Number(t.amount), 0);
          return {
            brand: p.collaboration.brand.name,
            title: p.collaboration.title,
            outstanding: Math.max(0, net - rec),
            dueDate: p.dueDate,
          };
        })
        .filter((p) => p.outstanding > 0);

      if (pending.length === 0) {
        return {
          question,
          answer: 'Great news — no brands currently owe you money in this workspace!',
          highlights: ['₹0 outstanding across all tracked payments'],
        };
      }

      const totalOwed = pending.reduce((s, p) => s + p.outstanding, 0);
      const top = pending[0];
      const draftMessage = `Hi ${top.brand} team,\n\nHope you're doing well! I'm following up on the pending payment of ${formatCurrency(top.outstanding, currency)} for our "${top.title}" collaboration. Could you please share an update on the payout timeline?\n\nThank you so much!`;

      return {
        question,
        answer: `${pending.length} brand${pending.length === 1 ? '' : 's'} currently owe you a total of ${formatCurrency(totalOwed, currency)}.`,
        highlights: pending.map(
          (p) =>
            `${p.brand} (${p.title}): ${formatCurrency(p.outstanding, currency)} owed`,
        ),
        draftMessage,
      };
    }

    // 2. Usage rights expiring
    if (q.includes('usage') || q.includes('expir') || q.includes('rights')) {
      const rights = await this.prisma.usageRight.findMany({
        where: { collaboration: { workspaceId, deletedAt: null } },
        include: {
          collaboration: {
            select: { title: true, brand: { select: { name: true } } },
          },
        },
        orderBy: { expiryDate: 'asc' },
      });

      if (rights.length === 0) {
        return {
          question,
          answer: 'You have no tracked ad usage rights expiring right now.',
          highlights: ['Add usage rights under Calendar → Rights to get 7d & 1d alerts'],
        };
      }

      const now = Date.now();
      return {
        question,
        answer: `You have ${rights.length} tracked usage right${rights.length === 1 ? '' : 's'}. Reach out before expiry to pitch a renewal fee!`,
        highlights: rights.map((u) => {
          const days = Math.ceil((u.expiryDate.getTime() - now) / 86400000);
          return `${u.collaboration.brand.name} (${u.collaboration.title}): ${days <= 0 ? 'Expired' : `expires in ${days}d`}`;
        }),
      };
    }

    // 3. Deadlines / deliverables
    if (
      q.includes('deadline') ||
      q.includes('deliverable') ||
      q.includes('post') ||
      q.includes('shoot')
    ) {
      const deliverables = await this.prisma.deliverable.findMany({
        where: {
          status: { not: DeliverableStatus.PUBLISHED },
          collaboration: { workspaceId, deletedAt: null },
        },
        include: {
          collaboration: {
            select: { title: true, brand: { select: { name: true } } },
          },
        },
        orderBy: { publishDeadline: 'asc' },
        take: 6,
      });

      if (deliverables.length === 0) {
        return {
          question,
          answer: 'You have no pending deliverables right now — all caught up!',
          highlights: ['0 pending reels, stories, or posts'],
        };
      }

      return {
        question,
        answer: `You have ${deliverables.length} upcoming deliverable${deliverables.length === 1 ? '' : 's'} to complete.`,
        highlights: deliverables.map(
          (d) =>
            `${d.collaboration.brand.name}: ${d.title} (${d.status.replace(/_/g, ' ')})`,
        ),
      };
    }

    // 4. Default: Monthly earnings & business snapshot
    const analytics = await this.getAnalytics(workspaceId);
    const thisMonth =
      analytics.monthlyEarnings[analytics.monthlyEarnings.length - 1]?.amount ??
      0;

    return {
      question,
      answer: `This month you've received ${formatCurrency(thisMonth, currency)} in cash payouts, with an average deal value of ${formatCurrency(analytics.averageDealValue, currency)}.`,
      highlights: [
        `Monthly cash received: ${formatCurrency(thisMonth, currency)}`,
        `Average deal value: ${formatCurrency(analytics.averageDealValue, currency)}`,
        `Negotiation uplift earned: +${formatCurrency(analytics.negotiationUpliftTotal, currency)} (${analytics.negotiationUpliftPercent}%)`,
        `PR & Barter product value: ${formatCurrency(analytics.totalPrBarterValue, currency)}`,
      ],
    };
  }
}
