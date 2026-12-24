import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DeliverableStatus,
  FollowUpStatus,
  PaymentStatus,
  ReminderChannel,
  ReminderStatus,
} from '@creator-desk/database';
import {
  CalendarEventDto,
  FollowUpDto,
  ReminderDto,
  UsageRightDto,
} from '@creator-desk/shared';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateFollowUpDto,
  CreateReminderDto,
  CreateUsageRightDto,
  SnoozeReminderDto,
  UpdateFollowUpDto,
} from './dto/workflow.dto';

@Injectable()
export class WorkflowService {
  constructor(private readonly prisma: PrismaService) {}

  // =========================================================================
  // FOLLOW-UPS
  // =========================================================================

  async listFollowUps(workspaceId: string): Promise<FollowUpDto[]> {
    const items = await this.prisma.followUp.findMany({
      where: { collaboration: { workspaceId, deletedAt: null } },
      include: {
        collaboration: {
          select: { title: true, brand: { select: { name: true } } },
        },
      },
      orderBy: { scheduledAt: 'asc' },
    });

    return items.map((f) => ({
      id: f.id,
      collaborationId: f.collaborationId,
      collaborationTitle: f.collaboration.title,
      brandName: f.collaboration.brand.name,
      reason: f.reason,
      notes: f.notes,
      scheduledAt: f.scheduledAt.toISOString(),
      status: f.status,
    }));
  }

  async createFollowUp(
    workspaceId: string,
    userId: string,
    dto: CreateFollowUpDto,
  ): Promise<FollowUpDto> {
    const collab = await this.prisma.collaboration.findFirst({
      where: { id: dto.collaborationId, workspaceId, deletedAt: null },
      include: { brand: { select: { name: true } } },
    });
    if (!collab) {
      throw new BadRequestException('Collaboration not found in this workspace');
    }

    const scheduledAt = new Date(dto.scheduledAt);
    const created = await this.prisma.$transaction(async (tx) => {
      const followUp = await tx.followUp.create({
        data: {
          collaborationId: dto.collaborationId,
          reason: dto.reason.trim(),
          notes: dto.notes?.trim(),
          scheduledAt,
          status: FollowUpStatus.PENDING,
        },
      });

      // Automatically schedule a smart reminder for this follow-up
      await tx.reminder.create({
        data: {
          workspaceId,
          title: `Follow up with ${collab.brand.name}`,
          message: `${dto.reason.trim()} (${collab.title})`,
          scheduledAt,
          channel: ReminderChannel.IN_APP,
          status: ReminderStatus.SCHEDULED,
          idempotencyKey: `followup:${followUp.id}`,
        },
      });

      await tx.activityLog.create({
        data: {
          workspaceId,
          userId,
          entityType: 'FOLLOW_UP',
          entityId: followUp.id,
          action: `Scheduled follow-up for ${collab.brand.name}: ${dto.reason.trim()}`,
        },
      });

      return followUp;
    });

    return {
      id: created.id,
      collaborationId: created.collaborationId,
      collaborationTitle: collab.title,
      brandName: collab.brand.name,
      reason: created.reason,
      notes: created.notes,
      scheduledAt: created.scheduledAt.toISOString(),
      status: created.status,
    };
  }

  async updateFollowUp(
    workspaceId: string,
    followUpId: string,
    dto: UpdateFollowUpDto,
  ): Promise<FollowUpDto> {
    const existing = await this.prisma.followUp.findFirst({
      where: {
        id: followUpId,
        collaboration: { workspaceId, deletedAt: null },
      },
      include: {
        collaboration: {
          select: { title: true, brand: { select: { name: true } } },
        },
      },
    });
    if (!existing) {
      throw new NotFoundException('Follow-up not found');
    }

    const updated = await this.prisma.followUp.update({
      where: { id: followUpId },
      data: {
        status: dto.status,
        ...(dto.scheduledAt ? { scheduledAt: new Date(dto.scheduledAt) } : {}),
      },
    });

    return {
      id: updated.id,
      collaborationId: updated.collaborationId,
      collaborationTitle: existing.collaboration.title,
      brandName: existing.collaboration.brand.name,
      reason: updated.reason,
      notes: updated.notes,
      scheduledAt: updated.scheduledAt.toISOString(),
      status: updated.status,
    };
  }

  // =========================================================================
  // SMART REMINDERS
  // =========================================================================

  async listReminders(workspaceId: string): Promise<ReminderDto[]> {
    const now = new Date();
    const reminders = await this.prisma.reminder.findMany({
      where: {
        workspaceId,
        status: {
          in: [
            ReminderStatus.SCHEDULED,
            ReminderStatus.SENT,
            ReminderStatus.SNOOZED,
          ],
        },
      },
      orderBy: { scheduledAt: 'asc' },
    });

    return reminders.map((r) => {
      const effectiveTime = r.snoozedUntil ?? r.scheduledAt;
      return {
        id: r.id,
        workspaceId: r.workspaceId,
        title: r.title,
        message: r.message,
        scheduledAt: r.scheduledAt.toISOString(),
        snoozedUntil: r.snoozedUntil ? r.snoozedUntil.toISOString() : null,
        channel: r.channel,
        status: r.status,
        isOverdue: effectiveTime < now,
      };
    });
  }

  async createReminder(
    workspaceId: string,
    dto: CreateReminderDto,
  ): Promise<ReminderDto> {
    const scheduledAt = new Date(dto.scheduledAt);
    const created = await this.prisma.reminder.create({
      data: {
        workspaceId,
        title: dto.title.trim(),
        message: dto.message?.trim(),
        scheduledAt,
        channel: dto.channel ?? ReminderChannel.IN_APP,
        status: ReminderStatus.SCHEDULED,
      },
    });

    return {
      id: created.id,
      workspaceId: created.workspaceId,
      title: created.title,
      message: created.message,
      scheduledAt: created.scheduledAt.toISOString(),
      snoozedUntil: null,
      channel: created.channel,
      status: created.status,
      isOverdue: created.scheduledAt < new Date(),
    };
  }

  async snoozeReminder(
    workspaceId: string,
    reminderId: string,
    dto: SnoozeReminderDto,
  ): Promise<ReminderDto> {
    const existing = await this.prisma.reminder.findFirst({
      where: { id: reminderId, workspaceId },
    });
    if (!existing) {
      throw new NotFoundException('Reminder not found');
    }

    const snoozedUntil = dto.snoozedUntil
      ? new Date(dto.snoozedUntil)
      : new Date(Date.now() + (dto.minutes ?? 60) * 60 * 1000);

    const updated = await this.prisma.reminder.update({
      where: { id: reminderId },
      data: {
        status: ReminderStatus.SNOOZED,
        snoozedUntil,
      },
    });

    return {
      id: updated.id,
      workspaceId: updated.workspaceId,
      title: updated.title,
      message: updated.message,
      scheduledAt: updated.scheduledAt.toISOString(),
      snoozedUntil: updated.snoozedUntil?.toISOString() ?? null,
      channel: updated.channel,
      status: updated.status,
      isOverdue: false,
    };
  }

  async resolveReminder(
    workspaceId: string,
    reminderId: string,
    status: ReminderStatus,
  ) {
    const existing = await this.prisma.reminder.findFirst({
      where: { id: reminderId, workspaceId },
    });
    if (!existing) {
      throw new NotFoundException('Reminder not found');
    }

    await this.prisma.reminder.update({
      where: { id: reminderId },
      data: { status },
    });

    return { success: true, status };
  }

  // =========================================================================
  // USAGE RIGHTS & EXPIRY ALERTS
  // =========================================================================

  async listUsageRights(workspaceId: string): Promise<UsageRightDto[]> {
    const now = Date.now();
    const items = await this.prisma.usageRight.findMany({
      where: { collaboration: { workspaceId, deletedAt: null } },
      include: {
        collaboration: {
          select: { title: true, brand: { select: { name: true } } },
        },
      },
      orderBy: { expiryDate: 'asc' },
    });

    return items.map((u) => {
      const daysUntilExpiry = Math.ceil(
        (u.expiryDate.getTime() - now) / (24 * 60 * 60 * 1000),
      );
      return {
        id: u.id,
        collaborationId: u.collaborationId,
        collaborationTitle: u.collaboration.title,
        brandName: u.collaboration.brand.name,
        type: u.type,
        startDate: u.startDate.toISOString(),
        expiryDate: u.expiryDate.toISOString(),
        platforms: u.platforms,
        whitelisting: u.whitelisting,
        exclusivityDays: u.exclusivityDays,
        renewalFee: u.renewalFee ? Number(u.renewalFee) : null,
        daysUntilExpiry,
        expiringSoon: daysUntilExpiry <= 7,
      };
    });
  }

  async createUsageRight(
    workspaceId: string,
    userId: string,
    dto: CreateUsageRightDto,
  ): Promise<UsageRightDto> {
    const collab = await this.prisma.collaboration.findFirst({
      where: { id: dto.collaborationId, workspaceId, deletedAt: null },
      include: { brand: { select: { name: true } } },
    });
    if (!collab) {
      throw new BadRequestException('Collaboration not found in this workspace');
    }

    const startDate = new Date(dto.startDate);
    const expiryDate = new Date(dto.expiryDate);

    const created = await this.prisma.$transaction(async (tx) => {
      const right = await tx.usageRight.create({
        data: {
          collaborationId: dto.collaborationId,
          type: dto.type,
          startDate,
          expiryDate,
          platforms: dto.platforms ?? ['Instagram'],
          whitelisting: dto.whitelisting ?? false,
          exclusivityDays: dto.exclusivityDays,
          renewalFee: dto.renewalFee,
        },
      });

      // Auto-schedule 7-day-before and 1-day-before expiry reminders
      const sevenDaysBefore = new Date(
        expiryDate.getTime() - 7 * 24 * 60 * 60 * 1000,
      );
      const oneDayBefore = new Date(
        expiryDate.getTime() - 1 * 24 * 60 * 60 * 1000,
      );

      await tx.reminder.createMany({
        data: [
          {
            workspaceId,
            title: `Usage rights expiring in 7 days · ${collab.brand.name}`,
            message: `Negotiate renewal fee for "${collab.title}" before ${expiryDate.toDateString()}.`,
            scheduledAt: sevenDaysBefore,
            channel: ReminderChannel.IN_APP,
            status: ReminderStatus.SCHEDULED,
            idempotencyKey: `usage:${right.id}:7d`,
          },
          {
            workspaceId,
            title: `Usage rights expire tomorrow · ${collab.brand.name}`,
            message: `Final reminder to renew or stop ads for "${collab.title}".`,
            scheduledAt: oneDayBefore,
            channel: ReminderChannel.IN_APP,
            status: ReminderStatus.SCHEDULED,
            idempotencyKey: `usage:${right.id}:1d`,
          },
        ],
      });

      await tx.activityLog.create({
        data: {
          workspaceId,
          userId,
          entityType: 'USAGE_RIGHT',
          entityId: right.id,
          action: `Added ${dto.type} usage rights for "${collab.title}" (expires ${expiryDate.toDateString()})`,
        },
      });

      return right;
    });

    const daysUntilExpiry = Math.ceil(
      (created.expiryDate.getTime() - Date.now()) / (24 * 60 * 60 * 1000),
    );

    return {
      id: created.id,
      collaborationId: created.collaborationId,
      collaborationTitle: collab.title,
      brandName: collab.brand.name,
      type: created.type,
      startDate: created.startDate.toISOString(),
      expiryDate: created.expiryDate.toISOString(),
      platforms: created.platforms,
      whitelisting: created.whitelisting,
      exclusivityDays: created.exclusivityDays,
      renewalFee: created.renewalFee ? Number(created.renewalFee) : null,
      daysUntilExpiry,
      expiringSoon: daysUntilExpiry <= 7,
    };
  }

  // =========================================================================
  // UNIFIED CONTENT CALENDAR
  // =========================================================================

  async getCalendarEvents(workspaceId: string): Promise<CalendarEventDto[]> {
    const now = new Date();
    const [deliverables, payments, followUps, usageRights] = await Promise.all([
      this.prisma.deliverable.findMany({
        where: {
          status: { not: DeliverableStatus.PUBLISHED },
          collaboration: { workspaceId, deletedAt: null },
        },
        include: {
          collaboration: {
            select: { title: true, brand: { select: { name: true } } },
          },
        },
      }),
      this.prisma.payment.findMany({
        where: {
          status: { not: PaymentStatus.PAID },
          dueDate: { not: null },
          collaboration: { workspaceId, deletedAt: null },
        },
        include: {
          collaboration: {
            select: { title: true, brand: { select: { name: true } } },
          },
        },
      }),
      this.prisma.followUp.findMany({
        where: {
          status: { in: [FollowUpStatus.PENDING, FollowUpStatus.SNOOZED] },
          collaboration: { workspaceId, deletedAt: null },
        },
        include: {
          collaboration: {
            select: { title: true, brand: { select: { name: true } } },
          },
        },
      }),
      this.prisma.usageRight.findMany({
        where: { collaboration: { workspaceId, deletedAt: null } },
        include: {
          collaboration: {
            select: { title: true, brand: { select: { name: true } } },
          },
        },
      }),
    ]);

    const events: CalendarEventDto[] = [];

    for (const d of deliverables) {
      const dt = d.publishDeadline ?? d.submissionDeadline ?? d.shootDeadline;
      if (!dt) continue;
      events.push({
        id: `del-${d.id}`,
        kind: 'DELIVERABLE',
        title: d.title,
        subtitle: `${d.collaboration.brand.name} · ${d.collaboration.title}`,
        date: dt.toISOString(),
        status: d.status,
        urgent: dt < now,
      });
    }

    for (const p of payments) {
      if (!p.dueDate) continue;
      events.push({
        id: `pay-${p.id}`,
        kind: 'PAYMENT',
        title: `Payment due · ${p.collaboration.brand.name}`,
        subtitle: `${p.collaboration.title} (${p.currency} ${Number(p.totalAmount)})`,
        date: p.dueDate.toISOString(),
        status: p.status,
        urgent: p.dueDate < now,
      });
    }

    for (const f of followUps) {
      events.push({
        id: `fu-${f.id}`,
        kind: 'FOLLOW_UP',
        title: `Follow-up · ${f.collaboration.brand.name}`,
        subtitle: f.reason,
        date: f.scheduledAt.toISOString(),
        status: f.status,
        urgent: f.scheduledAt < now,
      });
    }

    for (const u of usageRights) {
      events.push({
        id: `ur-${u.id}`,
        kind: 'USAGE_EXPIRY',
        title: `Usage rights expire · ${u.collaboration.brand.name}`,
        subtitle: `${u.collaboration.title} (${u.type.replace(/_/g, ' ')})`,
        date: u.expiryDate.toISOString(),
        status: u.type,
        urgent:
          u.expiryDate.getTime() - now.getTime() <= 7 * 24 * 60 * 60 * 1000,
      });
    }

    return events.sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );
  }
}
