import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CollaborationStage,
  CollaborationType,
  DeliverableStatus,
  PaymentStatus,
  Prisma,
} from '@creator-desk/database';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateCollaborationDto,
  CreateDeliverableDto,
  UpdateCollaborationDto,
  UpdateDeliverableDto,
} from './dto/collaboration.dto';

function serializeCollaboration<
  T extends {
    offeredAmount: Prisma.Decimal | null;
    finalAmount: Prisma.Decimal | null;
    barterValue: Prisma.Decimal | null;
  },
>(collab: T) {
  return {
    ...collab,
    offeredAmount: collab.offeredAmount ? Number(collab.offeredAmount) : null,
    finalAmount: collab.finalAmount ? Number(collab.finalAmount) : null,
    barterValue: collab.barterValue ? Number(collab.barterValue) : null,
  };
}

@Injectable()
export class CollaborationsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    workspaceId: string,
    filters: {
      stage?: CollaborationStage;
      type?: CollaborationType;
      brandId?: string;
      search?: string;
    },
  ) {
    const where: Prisma.CollaborationWhereInput = {
      workspaceId,
      deletedAt: null,
      ...(filters.stage ? { stage: filters.stage } : {}),
      ...(filters.type ? { type: filters.type } : {}),
      ...(filters.brandId ? { brandId: filters.brandId } : {}),
      ...(filters.search
        ? {
            OR: [
              { title: { contains: filters.search, mode: 'insensitive' } },
              { collabCode: { contains: filters.search, mode: 'insensitive' } },
              {
                brand: {
                  name: { contains: filters.search, mode: 'insensitive' },
                },
              },
            ],
          }
        : {}),
    };

    const items = await this.prisma.collaboration.findMany({
      where,
      include: {
        brand: {
          select: {
            id: true,
            name: true,
            instagramHandle: true,
            category: true,
          },
        },
        deliverables: { orderBy: { publishDeadline: 'asc' } },
        _count: { select: { deliverables: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return items.map((item) => ({
      ...serializeCollaboration(item),
      deliverableCount: item._count.deliverables,
      _count: undefined,
    }));
  }

  async create(
    workspaceId: string,
    userId: string,
    dto: CreateCollaborationDto,
  ) {
    const brand = await this.prisma.brand.findFirst({
      where: { id: dto.brandId, workspaceId, deletedAt: null },
    });
    if (!brand) {
      throw new BadRequestException('Brand not found in this workspace');
    }

    const created = await this.prisma.$transaction(async (tx) => {
      let collabCode = dto.collabCode?.trim();
      if (!collabCode) {
        const count = await tx.collaboration.count({ where: { workspaceId } });
        collabCode = `COL${String(count + 1).padStart(3, '0')}`;
      }

      const collab = await tx.collaboration.create({
        data: {
          workspaceId,
          brandId: dto.brandId,
          creatorProfileId: dto.creatorProfileId,
          ownerUserId: userId,
          collabCode,
          title: dto.title.trim(),
          type: dto.type ?? CollaborationType.PAID,
          platform: dto.platform,
          stage: dto.stage ?? CollaborationStage.INQUIRY,
          offeredAmount: dto.offeredAmount,
          finalAmount: dto.finalAmount,
          barterValue: dto.barterValue,
          currency: dto.currency || 'INR',
          receivedAt: new Date(),
          startDate: dto.startDate ? new Date(dto.startDate) : undefined,
          endDate: dto.endDate ? new Date(dto.endDate) : undefined,
          brief: dto.brief?.trim(),
          notes: dto.notes?.trim(),
          ...(dto.trackerMeta !== undefined
            ? { trackerMeta: dto.trackerMeta as Prisma.InputJsonValue }
            : {}),
          ...(dto.deliverables?.length
            ? {
                deliverables: {
                  create: dto.deliverables.map((d) => ({
                    title: d.title.trim(),
                    type: d.type,
                    platform: d.platform,
                    quantity: d.quantity ?? 1,
                    scriptDeadline: d.scriptDeadline
                      ? new Date(d.scriptDeadline)
                      : undefined,
                    shootDeadline: d.shootDeadline
                      ? new Date(d.shootDeadline)
                      : undefined,
                    submissionDeadline: d.submissionDeadline
                      ? new Date(d.submissionDeadline)
                      : undefined,
                    approvalDeadline: d.approvalDeadline
                      ? new Date(d.approvalDeadline)
                      : undefined,
                    publishDeadline: d.publishDeadline
                      ? new Date(d.publishDeadline)
                      : undefined,
                  })),
                },
              }
            : {}),
        },
        include: {
          brand: {
            select: {
              id: true,
              name: true,
              instagramHandle: true,
              category: true,
            },
          },
          deliverables: true,
        },
      });

      await tx.activityLog.create({
        data: {
          workspaceId,
          userId,
          entityType: 'COLLABORATION',
          entityId: collab.id,
          action: `Created deal "${collab.title}" with ${brand.name}`,
        },
      });

      return collab;
    });

    return {
      ...serializeCollaboration(created),
      deliverableCount: created.deliverables.length,
    };
  }

  async getById(workspaceId: string, collaborationId: string) {
    const collab = await this.prisma.collaboration.findFirst({
      where: { id: collaborationId, workspaceId, deletedAt: null },
      include: {
        brand: {
          include: {
            contacts: { orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }] },
          },
        },
        deliverables: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (!collab) {
      throw new NotFoundException('Collaboration not found');
    }

    return {
      ...serializeCollaboration(collab),
      deliverableCount: collab.deliverables.length,
    };
  }

  async update(
    workspaceId: string,
    userId: string,
    collaborationId: string,
    dto: UpdateCollaborationDto,
  ) {
    const existing = await this.prisma.collaboration.findFirst({
      where: { id: collaborationId, workspaceId, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('Collaboration not found');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const result = await tx.collaboration.update({
        where: { id: collaborationId },
        data: {
          ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
          ...(dto.type !== undefined ? { type: dto.type } : {}),
          ...(dto.platform !== undefined ? { platform: dto.platform } : {}),
          ...(dto.stage !== undefined ? { stage: dto.stage } : {}),
          ...(dto.offeredAmount !== undefined
            ? { offeredAmount: dto.offeredAmount }
            : {}),
          ...(dto.finalAmount !== undefined
            ? { finalAmount: dto.finalAmount }
            : {}),
          ...(dto.barterValue !== undefined
            ? { barterValue: dto.barterValue }
            : {}),
          ...(dto.startDate !== undefined
            ? { startDate: new Date(dto.startDate) }
            : {}),
          ...(dto.endDate !== undefined
            ? { endDate: new Date(dto.endDate) }
            : {}),
          ...(dto.brief !== undefined ? { brief: dto.brief?.trim() } : {}),
          ...(dto.notes !== undefined ? { notes: dto.notes?.trim() } : {}),
          ...(dto.collabCode !== undefined
            ? { collabCode: dto.collabCode?.trim() || null }
            : {}),
          ...(dto.trackerMeta !== undefined
            ? { trackerMeta: dto.trackerMeta as Prisma.InputJsonValue }
            : {}),
        },
        include: {
          brand: {
            select: {
              id: true,
              name: true,
              instagramHandle: true,
              category: true,
            },
          },
          deliverables: true,
        },
      });

      if (dto.stage && dto.stage !== existing.stage) {
        await tx.activityLog.create({
          data: {
            workspaceId,
            userId,
            entityType: 'COLLABORATION',
            entityId: collaborationId,
            action: `Moved "${result.title}" to ${dto.stage.replace(/_/g, ' ')}`,
          },
        });

        // Auto-settle linked payment when a cash deal is marked Done & Paid (COMPLETED)
        if (dto.stage === CollaborationStage.COMPLETED) {
          const dealAmount = Number(
            result.finalAmount ?? result.offeredAmount ?? 0,
          );
          const isCashDeal =
            result.type === CollaborationType.PAID ||
            result.type === CollaborationType.UGC ||
            result.type === CollaborationType.AFFILIATE;

          if (isCashDeal && dealAmount > 0) {
            const existingPayment = await tx.payment.findFirst({
              where: { collaborationId },
              include: { transactions: true },
            });

            if (!existingPayment) {
              await tx.payment.create({
                data: {
                  collaborationId,
                  totalAmount: dealAmount,
                  tdsAmount: 0,
                  gstAmount: 0,
                  currency: result.currency || 'INR',
                  status: PaymentStatus.PAID,
                  dueDate: result.endDate ?? new Date(),
                  transactions: {
                    create: {
                      amount: dealAmount,
                      paidAt: new Date(),
                      reference: 'Marked Done & Paid',
                    },
                  },
                },
              });
            } else {
              const netTotal = Math.max(
                0,
                Number(existingPayment.totalAmount) -
                  Number(existingPayment.tdsAmount || 0),
              );
              const alreadyReceived = existingPayment.transactions.reduce(
                (sum, t) => sum + Number(t.amount),
                0,
              );
              const remaining = Math.max(0, netTotal - alreadyReceived);

              if (remaining > 0) {
                await tx.paymentTransaction.create({
                  data: {
                    paymentId: existingPayment.id,
                    amount: remaining,
                    paidAt: new Date(),
                    reference: 'Marked Done & Paid',
                  },
                });
              }

              if (existingPayment.status !== PaymentStatus.PAID) {
                await tx.payment.update({
                  where: { id: existingPayment.id },
                  data: { status: PaymentStatus.PAID },
                });
              }
            }
          }
        }
      }

      return result;
    });

    return {
      ...serializeCollaboration(updated),
      deliverableCount: updated.deliverables.length,
    };
  }

  async remove(workspaceId: string, collaborationId: string) {
    const existing = await this.prisma.collaboration.findFirst({
      where: { id: collaborationId, workspaceId, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('Collaboration not found');
    }

    await this.prisma.collaboration.update({
      where: { id: collaborationId },
      data: { deletedAt: new Date() },
    });

    return { success: true };
  }

  async addDeliverable(
    workspaceId: string,
    userId: string,
    collaborationId: string,
    dto: CreateDeliverableDto,
  ) {
    const collab = await this.prisma.collaboration.findFirst({
      where: { id: collaborationId, workspaceId, deletedAt: null },
    });
    if (!collab) {
      throw new NotFoundException('Collaboration not found');
    }

    const deliverable = await this.prisma.$transaction(async (tx) => {
      const created = await tx.deliverable.create({
        data: {
          collaborationId,
          title: dto.title.trim(),
          type: dto.type,
          platform: dto.platform,
          quantity: dto.quantity ?? 1,
          scriptDeadline: dto.scriptDeadline
            ? new Date(dto.scriptDeadline)
            : undefined,
          shootDeadline: dto.shootDeadline
            ? new Date(dto.shootDeadline)
            : undefined,
          submissionDeadline: dto.submissionDeadline
            ? new Date(dto.submissionDeadline)
            : undefined,
          approvalDeadline: dto.approvalDeadline
            ? new Date(dto.approvalDeadline)
            : undefined,
          publishDeadline: dto.publishDeadline
            ? new Date(dto.publishDeadline)
            : undefined,
        },
      });

      await tx.activityLog.create({
        data: {
          workspaceId,
          userId,
          entityType: 'DELIVERABLE',
          entityId: created.id,
          action: `Added deliverable "${created.title}" to "${collab.title}"`,
        },
      });

      return created;
    });

    return deliverable;
  }

  async updateDeliverable(
    workspaceId: string,
    userId: string,
    collaborationId: string,
    deliverableId: string,
    dto: UpdateDeliverableDto,
  ) {
    const existing = await this.prisma.deliverable.findFirst({
      where: {
        id: deliverableId,
        collaborationId,
        collaboration: { workspaceId, deletedAt: null },
      },
    });
    if (!existing) {
      throw new NotFoundException('Deliverable not found');
    }

    const completedAt =
      dto.status === DeliverableStatus.PUBLISHED
        ? existing.completedAt ?? new Date()
        : dto.status
          ? null
          : undefined;

    const updated = await this.prisma.deliverable.update({
      where: { id: deliverableId },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.type !== undefined ? { type: dto.type } : {}),
        ...(dto.status !== undefined ? { status: dto.status, completedAt } : {}),
        ...(dto.quantity !== undefined ? { quantity: dto.quantity } : {}),
        ...(dto.scriptDeadline !== undefined
          ? { scriptDeadline: new Date(dto.scriptDeadline) }
          : {}),
        ...(dto.shootDeadline !== undefined
          ? { shootDeadline: new Date(dto.shootDeadline) }
          : {}),
        ...(dto.submissionDeadline !== undefined
          ? { submissionDeadline: new Date(dto.submissionDeadline) }
          : {}),
        ...(dto.approvalDeadline !== undefined
          ? { approvalDeadline: new Date(dto.approvalDeadline) }
          : {}),
        ...(dto.publishDeadline !== undefined
          ? { publishDeadline: new Date(dto.publishDeadline) }
          : {}),
        ...(dto.draftUrl !== undefined ? { draftUrl: dto.draftUrl } : {}),
        ...(dto.liveUrl !== undefined ? { liveUrl: dto.liveUrl } : {}),
        ...(dto.brandFeedback !== undefined
          ? { brandFeedback: dto.brandFeedback }
          : {}),
        ...(dto.revisionCount !== undefined
          ? { revisionCount: dto.revisionCount }
          : {}),
      },
    });

    if (dto.status && dto.status !== existing.status) {
      await this.prisma.activityLog.create({
        data: {
          workspaceId,
          userId,
          entityType: 'DELIVERABLE',
          entityId: deliverableId,
          action: `Marked "${updated.title}" as ${dto.status.replace(/_/g, ' ')}`,
        },
      });
    }

    return updated;
  }

  async removeDeliverable(
    workspaceId: string,
    collaborationId: string,
    deliverableId: string,
  ) {
    const existing = await this.prisma.deliverable.findFirst({
      where: {
        id: deliverableId,
        collaborationId,
        collaboration: { workspaceId, deletedAt: null },
      },
    });
    if (!existing) {
      throw new NotFoundException('Deliverable not found');
    }

    await this.prisma.deliverable.delete({ where: { id: deliverableId } });
    return { success: true };
  }
}
