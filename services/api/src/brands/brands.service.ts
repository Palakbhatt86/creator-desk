import { Injectable, NotFoundException } from '@nestjs/common';
import { BrandRelationshipStatus, Prisma } from '@creator-desk/database';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateBrandContactDto,
  CreateBrandDto,
  UpdateBrandDto,
} from './dto/brand.dto';

@Injectable()
export class BrandsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    workspaceId: string,
    query: { search?: string; status?: BrandRelationshipStatus },
  ) {
    const where: Prisma.BrandWhereInput = {
      workspaceId,
      deletedAt: null,
      ...(query.status ? { relationshipStatus: query.status } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { category: { contains: query.search, mode: 'insensitive' } },
              {
                instagramHandle: {
                  contains: query.search,
                  mode: 'insensitive',
                },
              },
              { agencyName: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const brands = await this.prisma.brand.findMany({
      where,
      include: {
        contacts: { orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }] },
        _count: {
          select: {
            collaborations: { where: { deletedAt: null } },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return brands.map((b) => ({
      ...b,
      collaborationCount: b._count.collaborations,
      _count: undefined,
    }));
  }

  async create(workspaceId: string, userId: string, dto: CreateBrandDto) {
    const brand = await this.prisma.$transaction(async (tx) => {
      const created = await tx.brand.create({
        data: {
          workspaceId,
          name: dto.name.trim(),
          category: dto.category?.trim(),
          website: dto.website?.trim(),
          instagramHandle: dto.instagramHandle?.trim(),
          agencyName: dto.agencyName?.trim(),
          relationshipStatus:
            dto.relationshipStatus ?? BrandRelationshipStatus.ACTIVE,
          notes: dto.notes?.trim(),
          ...(dto.contactName?.trim()
            ? {
                contacts: {
                  create: {
                    name: dto.contactName.trim(),
                    email: dto.contactEmail?.trim().toLowerCase(),
                    phone: dto.contactPhone?.trim(),
                    isPrimary: true,
                  },
                },
              }
            : {}),
        },
        include: { contacts: true },
      });

      await tx.activityLog.create({
        data: {
          workspaceId,
          userId,
          entityType: 'BRAND',
          entityId: created.id,
          action: `Added brand ${created.name}`,
        },
      });

      return created;
    });

    return {
      ...brand,
      collaborationCount: 0,
    };
  }

  async getById(workspaceId: string, brandId: string) {
    const brand = await this.prisma.brand.findFirst({
      where: { id: brandId, workspaceId, deletedAt: null },
      include: {
        contacts: { orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }] },
        collaborations: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
          include: {
            _count: { select: { deliverables: true } },
          },
        },
      },
    });

    if (!brand) {
      throw new NotFoundException('Brand not found');
    }

    return {
      ...brand,
      collaborationCount: brand.collaborations.length,
      collaborations: brand.collaborations.map((c) => ({
        ...c,
        offeredAmount: c.offeredAmount ? Number(c.offeredAmount) : null,
        finalAmount: c.finalAmount ? Number(c.finalAmount) : null,
        barterValue: c.barterValue ? Number(c.barterValue) : null,
        deliverableCount: c._count.deliverables,
        _count: undefined,
      })),
    };
  }

  async update(workspaceId: string, brandId: string, dto: UpdateBrandDto) {
    const existing = await this.prisma.brand.findFirst({
      where: { id: brandId, workspaceId, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('Brand not found');
    }

    return this.prisma.brand.update({
      where: { id: brandId },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.category !== undefined
          ? { category: dto.category?.trim() }
          : {}),
        ...(dto.website !== undefined ? { website: dto.website?.trim() } : {}),
        ...(dto.instagramHandle !== undefined
          ? { instagramHandle: dto.instagramHandle?.trim() }
          : {}),
        ...(dto.agencyName !== undefined
          ? { agencyName: dto.agencyName?.trim() }
          : {}),
        ...(dto.relationshipStatus !== undefined
          ? { relationshipStatus: dto.relationshipStatus }
          : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes?.trim() } : {}),
      },
      include: { contacts: true },
    });
  }

  async remove(workspaceId: string, brandId: string) {
    const existing = await this.prisma.brand.findFirst({
      where: { id: brandId, workspaceId, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('Brand not found');
    }

    await this.prisma.brand.update({
      where: { id: brandId },
      data: { deletedAt: new Date() },
    });

    return { success: true };
  }

  async addContact(
    workspaceId: string,
    brandId: string,
    dto: CreateBrandContactDto,
  ) {
    const brand = await this.prisma.brand.findFirst({
      where: { id: brandId, workspaceId, deletedAt: null },
    });
    if (!brand) {
      throw new NotFoundException('Brand not found');
    }

    return this.prisma.brandContact.create({
      data: {
        brandId,
        name: dto.name.trim(),
        role: dto.role?.trim(),
        email: dto.email?.trim().toLowerCase(),
        phone: dto.phone?.trim(),
        instagram: dto.instagram?.trim(),
        isPrimary: dto.isPrimary ?? false,
      },
    });
  }

  async removeContact(workspaceId: string, brandId: string, contactId: string) {
    const contact = await this.prisma.brandContact.findFirst({
      where: {
        id: contactId,
        brandId,
        brand: { workspaceId, deletedAt: null },
      },
    });
    if (!contact) {
      throw new NotFoundException('Contact not found');
    }

    await this.prisma.brandContact.delete({ where: { id: contactId } });
    return { success: true };
  }
}
