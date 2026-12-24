import { Injectable, NotFoundException } from '@nestjs/common';
import {
  ContentStatus,
  Prisma,
  ScriptKind,
  SocialPlatform,
} from '@creator-desk/database';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateContentItemDto,
  CreateContentSeriesDto,
  CreateScriptDto,
  UpdateContentItemDto,
  UpdateScriptDto,
} from './dto/content.dto';

@Injectable()
export class ContentService {
  constructor(private readonly prisma: PrismaService) {}

  async listContent(
    workspaceId: string,
    filters: {
      status?: ContentStatus;
      platform?: SocialPlatform;
      category?: string;
      seriesId?: string;
      search?: string;
    },
  ) {
    const where: Prisma.ContentItemWhereInput = {
      workspaceId,
      deletedAt: null,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.platform ? { platform: filters.platform } : {}),
      ...(filters.category ? { category: filters.category } : {}),
      ...(filters.seriesId ? { seriesId: filters.seriesId } : {}),
      ...(filters.search
        ? {
            OR: [
              { title: { contains: filters.search, mode: 'insensitive' } },
              { hook: { contains: filters.search, mode: 'insensitive' } },
              { caption: { contains: filters.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    return this.prisma.contentItem.findMany({
      where,
      include: {
        series: { select: { id: true, name: true, color: true } },
        collaboration: {
          select: {
            id: true,
            title: true,
            brand: { select: { name: true } },
          },
        },
        scriptDoc: { select: { id: true, title: true, kind: true } },
      },
      orderBy: [{ scheduledAt: 'asc' }, { updatedAt: 'desc' }],
    });
  }

  async createContent(workspaceId: string, dto: CreateContentItemDto) {
    return this.prisma.contentItem.create({
      data: {
        workspaceId,
        title: dto.title,
        category: dto.category,
        platform: dto.platform ?? SocialPlatform.INSTAGRAM,
        contentType: dto.contentType,
        status: dto.status ?? ContentStatus.IDEA,
        seriesId: dto.seriesId,
        collaborationId: dto.collaborationId,
        scriptId: dto.scriptId,
        hook: dto.hook,
        script: dto.script,
        caption: dto.caption,
        hashtags: dto.hashtags ?? [],
        referenceUrl: dto.referenceUrl,
        checklist: dto.checklist as Prisma.InputJsonValue | undefined,
        notes: dto.notes,
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : undefined,
        publishedAt: dto.publishedAt ? new Date(dto.publishedAt) : undefined,
        publishedUrl: dto.publishedUrl,
        views: dto.views,
        likes: dto.likes,
        comments: dto.comments,
        shares: dto.shares,
        saves: dto.saves,
        reach: dto.reach,
        followersGained: dto.followersGained,
      },
      include: {
        series: { select: { id: true, name: true, color: true } },
        collaboration: {
          select: {
            id: true,
            title: true,
            brand: { select: { name: true } },
          },
        },
      },
    });
  }

  async updateContent(
    workspaceId: string,
    id: string,
    dto: UpdateContentItemDto,
  ) {
    const existing = await this.prisma.contentItem.findFirst({
      where: { id, workspaceId, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('Content item not found');
    }

    const data: Prisma.ContentItemUpdateInput = {
      ...(dto.title !== undefined ? { title: dto.title } : {}),
      ...(dto.category !== undefined ? { category: dto.category } : {}),
      ...(dto.platform !== undefined ? { platform: dto.platform } : {}),
      ...(dto.contentType !== undefined ? { contentType: dto.contentType } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
      ...(dto.hook !== undefined ? { hook: dto.hook } : {}),
      ...(dto.script !== undefined ? { script: dto.script } : {}),
      ...(dto.caption !== undefined ? { caption: dto.caption } : {}),
      ...(dto.hashtags !== undefined ? { hashtags: dto.hashtags } : {}),
      ...(dto.referenceUrl !== undefined ? { referenceUrl: dto.referenceUrl } : {}),
      ...(dto.checklist !== undefined
        ? { checklist: dto.checklist as Prisma.InputJsonValue }
        : {}),
      ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
      ...(dto.scheduledAt !== undefined
        ? { scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : null }
        : {}),
      ...(dto.publishedAt !== undefined
        ? { publishedAt: dto.publishedAt ? new Date(dto.publishedAt) : null }
        : {}),
      ...(dto.publishedUrl !== undefined ? { publishedUrl: dto.publishedUrl } : {}),
      ...(dto.views !== undefined ? { views: dto.views } : {}),
      ...(dto.likes !== undefined ? { likes: dto.likes } : {}),
      ...(dto.comments !== undefined ? { comments: dto.comments } : {}),
      ...(dto.shares !== undefined ? { shares: dto.shares } : {}),
      ...(dto.saves !== undefined ? { saves: dto.saves } : {}),
      ...(dto.reach !== undefined ? { reach: dto.reach } : {}),
      ...(dto.followersGained !== undefined
        ? { followersGained: dto.followersGained }
        : {}),
      ...(dto.seriesId !== undefined
        ? dto.seriesId
          ? { series: { connect: { id: dto.seriesId } } }
          : { series: { disconnect: true } }
        : {}),
      ...(dto.collaborationId !== undefined
        ? dto.collaborationId
          ? { collaboration: { connect: { id: dto.collaborationId } } }
          : { collaboration: { disconnect: true } }
        : {}),
      ...(dto.scriptId !== undefined
        ? dto.scriptId
          ? { scriptDoc: { connect: { id: dto.scriptId } } }
          : { scriptDoc: { disconnect: true } }
        : {}),
    };

    return this.prisma.contentItem.update({
      where: { id },
      data,
      include: {
        series: { select: { id: true, name: true, color: true } },
        collaboration: {
          select: {
            id: true,
            title: true,
            brand: { select: { name: true } },
          },
        },
      },
    });
  }

  async deleteContent(workspaceId: string, id: string) {
    const existing = await this.prisma.contentItem.findFirst({
      where: { id, workspaceId, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('Content item not found');
    }
    await this.prisma.contentItem.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return { deleted: true };
  }

  async getCalendarEvents(workspaceId: string) {
    const [contents, deliverables, tasks] = await Promise.all([
      this.prisma.contentItem.findMany({
        where: {
          workspaceId,
          deletedAt: null,
          OR: [{ scheduledAt: { not: null } }, { publishedAt: { not: null } }],
        },
        include: { series: { select: { name: true, color: true } } },
        orderBy: { scheduledAt: 'asc' },
      }),
      this.prisma.deliverable.findMany({
        where: {
          collaboration: { workspaceId, deletedAt: null },
          OR: [
            { publishDeadline: { not: null } },
            { submissionDeadline: { not: null } },
          ],
        },
        include: {
          collaboration: {
            select: { title: true, brand: { select: { name: true } } },
          },
        },
      }),
      this.prisma.task.findMany({
        where: { workspaceId, dueDate: { not: null } },
        orderBy: { dueDate: 'asc' },
      }),
    ]);

    return {
      contents,
      deliverables,
      tasks,
    };
  }

  async listSeries(workspaceId: string) {
    return this.prisma.contentSeries.findMany({
      where: { workspaceId },
      include: {
        _count: { select: { contents: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async createSeries(workspaceId: string, dto: CreateContentSeriesDto) {
    return this.prisma.contentSeries.create({
      data: {
        workspaceId,
        name: dto.name,
        description: dto.description,
        color: dto.color ?? '#7C3AED',
        platform: dto.platform ?? SocialPlatform.INSTAGRAM,
        cadence: dto.cadence,
      },
    });
  }

  async deleteSeries(workspaceId: string, id: string) {
    const existing = await this.prisma.contentSeries.findFirst({
      where: { id, workspaceId },
    });
    if (!existing) {
      throw new NotFoundException('Content series not found');
    }
    await this.prisma.contentSeries.delete({ where: { id } });
    return { deleted: true };
  }

  async listScripts(
    workspaceId: string,
    filters: { kind?: ScriptKind; search?: string },
  ) {
    return this.prisma.scriptDocument.findMany({
      where: {
        workspaceId,
        deletedAt: null,
        ...(filters.kind ? { kind: filters.kind } : {}),
        ...(filters.search
          ? {
              OR: [
                { title: { contains: filters.search, mode: 'insensitive' } },
                { content: { contains: filters.search, mode: 'insensitive' } },
                { category: { contains: filters.search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: [{ isPinned: 'desc' }, { updatedAt: 'desc' }],
    });
  }

  async createScript(workspaceId: string, dto: CreateScriptDto) {
    return this.prisma.scriptDocument.create({
      data: {
        workspaceId,
        title: dto.title,
        kind: dto.kind ?? ScriptKind.SCRIPT,
        category: dto.category,
        content: dto.content,
        tags: dto.tags ?? [],
        notes: dto.notes,
        isPinned: dto.isPinned ?? false,
      },
    });
  }

  async updateScript(workspaceId: string, id: string, dto: UpdateScriptDto) {
    const existing = await this.prisma.scriptDocument.findFirst({
      where: { id, workspaceId, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('Script document not found');
    }

    return this.prisma.scriptDocument.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title } : {}),
        ...(dto.kind !== undefined ? { kind: dto.kind } : {}),
        ...(dto.category !== undefined ? { category: dto.category } : {}),
        ...(dto.content !== undefined
          ? { content: dto.content, version: { increment: 1 } }
          : {}),
        ...(dto.tags !== undefined ? { tags: dto.tags } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
        ...(dto.isPinned !== undefined ? { isPinned: dto.isPinned } : {}),
      },
    });
  }

  async deleteScript(workspaceId: string, id: string) {
    const existing = await this.prisma.scriptDocument.findFirst({
      where: { id, workspaceId, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('Script document not found');
    }
    await this.prisma.scriptDocument.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return { deleted: true };
  }
}
