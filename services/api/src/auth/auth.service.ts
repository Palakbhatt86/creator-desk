import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomInt, randomUUID } from 'crypto';
import { WorkspaceRole, WorkspaceType } from '@creator-desk/database';
import { AuthResponseDto, WorkspaceSummaryDto } from '@creator-desk/shared';
import { PrismaService } from '../prisma/prisma.service';
import {
  hashPassword,
  hashToken,
  slugify,
  verifyPassword,
} from '../common/utils/crypto.util';
import {
  LoginDto,
  RegisterDto,
  ResetPasswordDto,
  UpdateProfileDto,
} from './dto/auth.dto';
import { normalizePhone, sendEmailOtp, sendSmsOtp } from './otp.provider';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const passwordHash = await hashPassword(dto.password);
    const workspaceType = dto.workspaceType ?? WorkspaceType.CREATOR;
    const workspaceName =
      dto.workspaceName?.trim() ||
      (workspaceType === WorkspaceType.AGENCY
        ? `${dto.name.trim()} Agency`
        : `${dto.name.trim()}'s Studio`);

    const userId = randomUUID();
    const { accessToken, refreshToken } = await this.signTokenPair(
      userId,
      normalizedEmail,
    );
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    let createdUser: {
      id: string;
      name: string;
      email: string;
      avatarUrl: string | null;
      memberships: Array<{
        role: WorkspaceRole;
        workspace: {
          id: string;
          name: string;
          slug: string;
          type: WorkspaceType;
          currency: string;
          timezone: string;
        };
      }>;
    };

    try {
      // Single DB round-trip: creates User + Workspace + Membership + CreatorProfile + RefreshToken atomically
      createdUser = await this.prisma.user.create({
        data: {
          id: userId,
          name: dto.name.trim(),
          email: normalizedEmail,
          phone: dto.phone ? normalizePhone(dto.phone) : undefined,
          passwordHash,
          memberships: {
            create: {
              role: WorkspaceRole.OWNER,
              workspace: {
                create: {
                  name: workspaceName,
                  slug: slugify(workspaceName),
                  type: workspaceType,
                  currency: dto.currency || 'INR',
                  timezone: dto.timezone || 'Asia/Kolkata',
                  ...(workspaceType === WorkspaceType.CREATOR
                    ? {
                        creatorProfiles: {
                          create: {
                            displayName: dto.name.trim(),
                          },
                        },
                      }
                    : {}),
                },
              },
            },
          },
          refreshTokens: {
            create: {
              tokenHash: hashToken(refreshToken),
              familyId: randomUUID(),
              expiresAt,
            },
          },
        },
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
          memberships: {
            select: {
              role: true,
              workspace: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  type: true,
                  currency: true,
                  timezone: true,
                },
              },
            },
          },
        },
      });
    } catch (err: any) {
      if (err?.code === 'P2002') {
        throw new ConflictException('An account with this email already exists');
      }
      throw err;
    }

    const ws = createdUser.memberships[0].workspace;
    const workspaceSummary: WorkspaceSummaryDto = {
      id: ws.id,
      name: ws.name,
      slug: ws.slug,
      type: ws.type,
      role: 'OWNER',
      currency: ws.currency,
      timezone: ws.timezone,
    };

    return {
      user: {
        id: createdUser.id,
        name: createdUser.name,
        email: createdUser.email,
        avatarUrl: createdUser.avatarUrl,
      },
      workspaces: [workspaceSummary],
      accessToken,
      refreshToken,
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

    const { accessToken, refreshToken } = await this.signTokenPair(
      user.id,
      user.email,
    );
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    // Persist refresh token without blocking the login response over remote DB latency
    void this.prisma.refreshToken
      .create({
        data: {
          userId: user.id,
          tokenHash: hashToken(refreshToken),
          familyId: randomUUID(),
          deviceInfo: dto.deviceInfo,
          expiresAt,
        },
      })
      .catch(() => {});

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
      accessToken,
      refreshToken,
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
        phone: user.phone,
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

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.phone !== undefined
          ? { phone: dto.phone.trim() ? normalizePhone(dto.phone) : null }
          : {}),
      },
      select: { id: true, name: true, email: true, phone: true, avatarUrl: true },
    });
    return updated;
  }

  private async findUserByIdentifier(identifier: string) {
    const raw = identifier.trim();
    const isEmail = raw.includes('@');
    if (isEmail) {
      const email = raw.toLowerCase();
      const user = await this.prisma.user.findUnique({
        where: { email },
        select: { id: true, name: true, email: true, phone: true, deletedAt: true },
      });
      return { user, channel: 'EMAIL' as const, target: email };
    }

    const normalized = normalizePhone(raw);
    const digits10 = normalized.replace(/\D/g, '').slice(-10);
    const user = await this.prisma.user.findFirst({
      where: {
        deletedAt: null,
        OR: [
          { phone: normalized },
          ...(digits10.length === 10
            ? [{ phone: { endsWith: digits10 } }]
            : []),
        ],
      },
      select: { id: true, name: true, email: true, phone: true, deletedAt: true },
    });
    return {
      user,
      channel: 'SMS' as const,
      target: user?.phone || normalized,
    };
  }

  private maskTarget(target: string, channel: 'EMAIL' | 'SMS'): string {
    if (channel === 'EMAIL') {
      const [local, domain] = target.split('@');
      if (!domain) return target;
      return `${local.slice(0, 2)}***@${domain}`;
    }
    return target.length > 4
      ? `${target.slice(0, 3)}****${target.slice(-4)}`
      : target;
  }

  async requestPasswordReset(identifier: string) {
    const { user, channel, target } = await this.findUserByIdentifier(identifier);
    if (!user || user.deletedAt) {
      throw new NotFoundException(
        channel === 'EMAIL'
          ? 'No account found with this email address'
          : 'No account found with this mobile number. Add your phone in Settings or reset via email.',
      );
    }

    const otp = String(randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    // Mark any prior unused OTPs as used and store the new hashed OTP
    await this.prisma.$transaction([
      this.prisma.passwordResetOtp.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
      }),
      this.prisma.passwordResetOtp.create({
        data: {
          userId: user.id,
          channel,
          target,
          codeHash: hashToken(otp),
          expiresAt,
        },
      }),
    ]);

    const delivery =
      channel === 'EMAIL'
        ? await sendEmailOtp(target, otp, user.name)
        : await sendSmsOtp(target, otp);

    const maskedTarget = this.maskTarget(target, channel);

    return {
      sent: true,
      channel,
      provider: delivery.provider,
      providerConfigured: delivery.delivered,
      maskedTarget,
      message: delivery.delivered
        ? `6-digit OTP sent via ${channel === 'EMAIL' ? 'Email' : 'SMS'} to ${maskedTarget}. Valid for 10 minutes.`
        : delivery.note ||
          `OTP generated for ${maskedTarget}. Configure BREVO_API_KEY (free) in your server env to deliver live emails.`,
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const { user } = await this.findUserByIdentifier(dto.identifier);
    if (!user || user.deletedAt) {
      throw new BadRequestException('Invalid reset request');
    }

    const record = await this.prisma.passwordResetOtp.findFirst({
      where: {
        userId: user.id,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!record) {
      throw new BadRequestException(
        'OTP has expired or was not requested. Please request a new code.',
      );
    }

    if (record.attempts >= 5) {
      throw new BadRequestException(
        'Too many invalid attempts. Please request a new OTP.',
      );
    }

    if (record.codeHash !== hashToken(dto.otp.trim())) {
      await this.prisma.passwordResetOtp.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
      });
      throw new BadRequestException('Invalid OTP code. Please try again.');
    }

    const newHash = await hashPassword(dto.newPassword);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: newHash },
      }),
      this.prisma.passwordResetOtp.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId: user.id, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    return {
      success: true,
      email: user.email,
      message: 'Password updated successfully! You can now sign in with your new password.',
    };
  }

  private async signTokenPair(userId: string, email: string) {
    const accessSecret =
      this.config.get<string>('JWT_ACCESS_SECRET') ||
      'dev-access-secret-change-me';
    const refreshSecret =
      this.config.get<string>('JWT_REFRESH_SECRET') ||
      'dev-refresh-secret-change-me';

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        { sub: userId, email },
        { secret: accessSecret, expiresIn: '15m' },
      ),
      this.jwtService.signAsync(
        { sub: userId, email, jti: randomUUID() },
        { secret: refreshSecret, expiresIn: '30d' },
      ),
    ]);

    return { accessToken, refreshToken };
  }

  private async issueTokenPair(
    userId: string,
    email: string,
    existingFamilyId?: string,
    deviceInfo?: string,
  ) {
    const { accessToken, refreshToken } = await this.signTokenPair(
      userId,
      email,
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
