import { Injectable } from '@nestjs/common';
import { CollaborationStage, DeliverableStatus } from '@creator-desk/database';
import { DashboardSummaryDto } from '@creator-desk/shared';
import { PrismaService } from '../prisma/prisma.service';

const TERMINAL_STAGES: CollaborationStage[] = [
  CollaborationStage.COMPLETED,
  CollaborationStage.REJECTED,
  CollaborationStage.CANCELLED,
];

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(workspaceId: string): Promise<DashboardSummaryDto> {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      collaborations,
      totalBrands,
      upcomingDeliverables,
      recentActivity,
      payments,
    ] = await Promise.all([
        this.prisma.collaboration.findMany({
          where: { workspaceId, deletedAt: null },
          select: {
            stage: true,
            finalAmount: true,
            offeredAmount: true,
            barterValue: true,
          },
        }),
        this.prisma.brand.count({
          where: { workspaceId, deletedAt: null },
        }),
        this.prisma.deliverable.findMany({
          where: {
            status: { not: DeliverableStatus.PUBLISHED },
            collaboration: { workspaceId, deletedAt: null },
          },
          include: {
            collaboration: {
              select: {
                id: true,
                title: true,
                brand: { select: { name: true } },
              },
            },
          },
          orderBy: [{ publishDeadline: 'asc' }, { submissionDeadline: 'asc' }],
          take: 6,
        }),
        this.prisma.activityLog.findMany({
          where: { workspaceId },
          orderBy: { createdAt: 'desc' },
          take: 8,
        }),
        this.prisma.payment.findMany({
          where: { collaboration: { workspaceId, deletedAt: null } },
          include: { transactions: true },
        }),
      ]);

    const pipelineCounts: Record<string, number> = {};
    let activeDeals = 0;
    let bookedRevenue = 0;
    let barterValue = 0;

    for (const deal of collaborations) {
      pipelineCounts[deal.stage] = (pipelineCounts[deal.stage] || 0) + 1;

      if (!TERMINAL_STAGES.includes(deal.stage)) {
        activeDeals += 1;
      }

      if (
        deal.stage !== CollaborationStage.INQUIRY &&
        deal.stage !== CollaborationStage.NEGOTIATION &&
        deal.stage !== CollaborationStage.REJECTED &&
        deal.stage !== CollaborationStage.CANCELLED
      ) {
        const cash = deal.finalAmount ?? deal.offeredAmount;
        if (cash) bookedRevenue += Number(cash);
        if (deal.barterValue) barterValue += Number(deal.barterValue);
      }
    }

    const pendingDeliverables = await this.prisma.deliverable.count({
      where: {
        status: { not: DeliverableStatus.PUBLISHED },
        collaboration: { workspaceId, deletedAt: null },
      },
    });

    let receivedRevenue = 0;
    let pendingPayments = 0;
    let monthlyEarnings = 0;

    for (const p of payments) {
      const netReceivable = Math.max(
        0,
        Number(p.totalAmount) - Number(p.tdsAmount),
      );
      const received = p.transactions.reduce(
        (sum, t) => sum + Number(t.amount),
        0,
      );
      receivedRevenue += received;
      pendingPayments += Math.max(0, netReceivable - received);
      for (const tx of p.transactions) {
        if (tx.paidAt >= monthStart) {
          monthlyEarnings += Number(tx.amount);
        }
      }
    }

    return {
      activeDeals,
      totalDeals: collaborations.length,
      totalBrands,
      pendingDeliverables,
      bookedRevenue,
      receivedRevenue,
      pendingPayments,
      monthlyEarnings,
      barterValue,
      pipelineCounts,
      upcomingDeliverables: upcomingDeliverables.map((d) => ({
        id: d.id,
        title: d.title,
        type: d.type,
        status: d.status,
        publishDeadline: d.publishDeadline
          ? d.publishDeadline.toISOString()
          : null,
        submissionDeadline: d.submissionDeadline
          ? d.submissionDeadline.toISOString()
          : null,
        collaborationId: d.collaboration.id,
        collaborationTitle: d.collaboration.title,
        brandName: d.collaboration.brand.name,
      })),
      recentActivity: recentActivity.map((a) => ({
        id: a.id,
        entityType: a.entityType,
        entityId: a.entityId,
        action: a.action,
        createdAt: a.createdAt.toISOString(),
      })),
    };
  }
}
