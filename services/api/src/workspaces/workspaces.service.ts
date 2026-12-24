import { Injectable, NotFoundException } from '@nestjs/common';
import { WorkspaceRole, WorkspaceType } from '@creator-desk/database';
import { PrismaService } from '../prisma/prisma.service';
import { slugify } from '../common/utils/crypto.util';
import {
  CreateCreatorProfileDto,
  CreateWorkspaceDto,
} from './dto/workspace.dto';

@Injectable()
export class WorkspacesService {
  constructor(private readonly prisma: PrismaService) {}

  async listForUser(userId: string) {
    const memberships = await this.prisma.workspaceMember.findMany({
      where: {
        userId,
        workspace: { deletedAt: null },
      },
      include: {
        workspace: {
          include: {
            _count: {
              select: {
                members: true,
                creatorProfiles: true,
                brands: true,
                collaborations: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return memberships.map((m) => ({
      id: m.workspace.id,
      name: m.workspace.name,
      slug: m.workspace.slug,
      type: m.workspace.type,
      role: m.role,
      currency: m.workspace.currency,
      timezone: m.workspace.timezone,
      counts: m.workspace._count,
    }));
  }

  async createWorkspace(userId: string, userName: string, dto: CreateWorkspaceDto) {
    const workspace = await this.prisma.workspace.create({
      data: {
        name: dto.name.trim(),
        slug: slugify(dto.name),
        type: dto.type,
        currency: dto.currency || 'INR',
        timezone: dto.timezone || 'Asia/Kolkata',
        members: {
          create: {
            userId,
            role: WorkspaceRole.OWNER,
          },
        },
        ...(dto.type === WorkspaceType.CREATOR
          ? {
              creatorProfiles: {
                create: {
                  displayName: userName,
                },
              },
            }
          : {}),
      },
      include: {
        creatorProfiles: true,
      },
    });

    return {
      id: workspace.id,
      name: workspace.name,
      slug: workspace.slug,
      type: workspace.type,
      role: WorkspaceRole.OWNER,
      currency: workspace.currency,
      timezone: workspace.timezone,
      creatorProfiles: workspace.creatorProfiles,
    };
  }

  async getById(workspaceId: string) {
    const workspace = await this.prisma.workspace.findFirst({
      where: { id: workspaceId, deletedAt: null },
      include: {
        creatorProfiles: {
          include: { socialAccounts: true },
          orderBy: { createdAt: 'asc' },
        },
        members: {
          include: {
            user: {
              select: { id: true, name: true, email: true, avatarUrl: true },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
        _count: {
          select: {
            brands: true,
            collaborations: true,
            tasks: true,
          },
        },
      },
    });

    if (!workspace) {
      throw new NotFoundException('Workspace not found');
    }

    return workspace;
  }

  async listCreatorProfiles(workspaceId: string) {
    return this.prisma.creatorProfile.findMany({
      where: { workspaceId },
      include: { socialAccounts: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  async createCreatorProfile(
    workspaceId: string,
    dto: CreateCreatorProfileDto,
  ) {
    return this.prisma.creatorProfile.create({
      data: {
        workspaceId,
        displayName: dto.displayName.trim(),
        niche: dto.niche?.trim(),
        bio: dto.bio?.trim(),
      },
    });
  }
}
