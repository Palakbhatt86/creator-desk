import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { WorkspaceRole } from '@creator-desk/database';
import { PrismaService } from '../../prisma/prisma.service';
import { WORKSPACE_ROLES_KEY } from '../decorators/auth.decorators';

@Injectable()
export class WorkspaceGuard implements CanActivate {
  private readonly membershipCache = new Map<
    string,
    { membership: any; expiresAt: number }
  >();
  private static readonly CACHE_TTL_MS = 60_000;

  constructor(
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user as { id: string } | undefined;
    const workspaceId: string | undefined =
      request.params?.workspaceId || request.headers['x-workspace-id'];

    if (!user || !workspaceId) {
      throw new ForbiddenException('Workspace context is required');
    }

    const cacheKey = `${workspaceId}:${user.id}`;
    const now = Date.now();
    const cached = this.membershipCache.get(cacheKey);
    let membership = cached && cached.expiresAt > now ? cached.membership : null;

    if (!membership) {
      membership = await this.prisma.workspaceMember.findUnique({
        where: {
          workspaceId_userId: {
            workspaceId,
            userId: user.id,
          },
        },
        include: {
          workspace: { select: { id: true, deletedAt: true } },
        },
      });

      if (!membership || membership.workspace.deletedAt) {
        this.membershipCache.delete(cacheKey);
        throw new NotFoundException('Workspace not found');
      }

      if (this.membershipCache.size > 500) {
        this.membershipCache.clear();
      }
      this.membershipCache.set(cacheKey, {
        membership,
        expiresAt: now + WorkspaceGuard.CACHE_TTL_MS,
      });
    }

    const requiredRoles = this.reflector.getAllAndOverride<WorkspaceRole[]>(
      WORKSPACE_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (requiredRoles && requiredRoles.length > 0) {
      if (!requiredRoles.includes(membership.role)) {
        throw new ForbiddenException(
          'Insufficient permissions in this workspace',
        );
      }
    }

    request.workspaceMembership = membership;
    return true;
  }
}
