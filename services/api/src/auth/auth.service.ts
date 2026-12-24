import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import { WorkspaceRole, WorkspaceType } from '@creator-desk/database';
import { AuthResponseDto, WorkspaceSummaryDto } from '@creator-desk/shared';
import { PrismaService } from '../prisma/prisma.service';
import {
  hashPassword,
  hashToken,
  slugify,
  verifyPassword,
} from '../common/utils/crypto.util';
import { LoginDto, RegisterDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await hashPassword(dto.password);
    const workspaceType = dto.workspaceType ?? WorkspaceType.CREATOR;
    const workspaceName =
      dto.workspaceName?.trim() ||
      (workspaceType === WorkspaceType.AGENCY
        ? `${dto.name.trim()} Agency`
        : `${dto.name.trim()}'s Desk`);

    const { user, workspace } = await this.prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          name: dto.name.trim(),
          email: normalizedEmail,
          passwordHash,
        },
      });

      const createdWorkspace = await tx.workspace.create({
        data: {
          name: workspaceName,
          slug: slugify(workspaceName),
          type: workspaceType,
          currency: dto.currency || 'INR',
          timezone: dto.timezone || 'Asia/Kolkata',
          members: {
            create: {
              userId: createdUser.id,
              role: WorkspaceRole.OWNER,
            },
          },
          ...(workspaceType === WorkspaceType.CREATOR
            ? {
                creatorProfiles: {
                  create: {
                    displayName: createdUser.name,
                  },
                },
              }
            : {}),
        },
      });

      return { user: createdUser, workspace: createdWorkspace };
    });

    const tokens = await this.issueTokenPair(user.id, user.email);

    const workspaceSummary: WorkspaceSummaryDto = {
      id: workspace.id,
      name: workspace.name,
      slug: workspace.slug,
      type: workspace.type,
      role: 'OWNER',
      currency: workspace.currency,
      timezone: workspace.timezone,
    };

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
      },
      workspaces: [workspaceSummary],
      ...tokens,
    };
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        memberships: {
          where: { workspace: { deletedAt: null } },
          include: { workspace: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!user || user.deletedAt || !user.passwordHash) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await verifyPassword(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const tokens = await this.issueTokenPair(
      user.id,
      user.email,
      undefined,
      dto.deviceInfo,
    );

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
      },
      workspaces: user.memberships.map((m) => ({
        id: m.workspace.id,
        name: m.workspace.name,
        slug: m.workspace.slug,
        type: m.workspace.type,
        role: m.role,
        currency: m.workspace.currency,
        timezone: m.workspace.timezone,
      })),
      ...tokens,
    };
  }

  async refresh(refreshToken: string) {
    const tokenHash = hashToken(refreshToken);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!stored || stored.user.deletedAt) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Reuse detection: if an already-revoked token is presented, revoke the entire family
    if (stored.revokedAt) {
      await this.prisma.refreshToken.updateMany({
        where: { familyId: stored.familyId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      throw new UnauthorizedException(
        'Refresh token reuse detected. Please log in again.',
      );
    }

    if (stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token expired');
    }

    const nextTokens = await this.issueTokenPair(
      stored.user.id,
      stored.user.email,
      stored.familyId,
      stored.deviceInfo ?? undefined,
    );

    const nextRecord = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: hashToken(nextTokens.refreshToken) },
      select: { id: true },
    });

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: {
        revokedAt: new Date(),
        replacedById: nextRecord?.id,
      },
    });

    return nextTokens;
  }

  async logout(refreshToken: string): Promise<{ success: boolean }> {
    const tokenHash = hashToken(refreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { success: true };
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        memberships: {
          where: { workspace: { deletedAt: null } },
          include: { workspace: true },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!user || user.deletedAt) {
      throw new UnauthorizedException('User not found');
    }

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
      },
      workspaces: user.memberships.map((m) => ({
        id: m.workspace.id,
        name: m.workspace.name,
        slug: m.workspace.slug,
        type: m.workspace.type,
        role: m.role,
        currency: m.workspace.currency,
        timezone: m.workspace.timezone,
      })),
    };
  }

  private async issueTokenPair(
    userId: string,
    email: string,
    existingFamilyId?: string,
    deviceInfo?: string,
  ) {
    const accessSecret =
      this.config.get<string>('JWT_ACCESS_SECRET') ||
      'dev-access-secret-change-me';
    const refreshSecret =
      this.config.get<string>('JWT_REFRESH_SECRET') ||
      'dev-refresh-secret-change-me';

    const accessToken = await this.jwtService.signAsync(
      { sub: userId, email },
      { secret: accessSecret, expiresIn: '15m' },
    );

    const refreshToken = await this.jwtService.signAsync(
      { sub: userId, email, jti: randomUUID() },
      { secret: refreshSecret, expiresIn: '30d' },
    );

    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: hashToken(refreshToken),
        familyId: existingFamilyId ?? randomUUID(),
        deviceInfo,
        expiresAt,
      },
    });

    return { accessToken, refreshToken };
  }
}
