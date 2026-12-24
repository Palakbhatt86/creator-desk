import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CollaborationStage,
  InvoiceStatus,
  PaymentStatus,
  Prisma,
} from '@creator-desk/database';
import {
  FinanceSummaryDto,
  InvoiceDto,
  PaymentDto,
} from '@creator-desk/shared';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateInvoiceDto,
  CreatePaymentDto,
  RecordTransactionDto,
  UpdateInvoiceStatusDto,
} from './dto/finance.dto';

function computePaymentStatus(
  totalAmount: number,
  tdsAmount: number,
  receivedAmount: number,
  dueDate: Date | null,
  currentStatus: PaymentStatus,
): PaymentStatus {
  const netReceivable = Math.max(0, totalAmount - tdsAmount);
  if (receivedAmount >= netReceivable && netReceivable > 0) {
    return PaymentStatus.PAID;
  }
  if (receivedAmount > 0) {
    return PaymentStatus.PARTIALLY_PAID;
  }
  if (dueDate && dueDate < new Date()) {
    return PaymentStatus.OVERDUE;
  }
  return currentStatus === PaymentStatus.INVOICE_SENT
    ? PaymentStatus.INVOICE_SENT
    : PaymentStatus.PENDING;
}

@Injectable()
export class FinanceService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(workspaceId: string): Promise<FinanceSummaryDto> {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [collaborations, payments] = await Promise.all([
      this.prisma.collaboration.findMany({
        where: { workspaceId, deletedAt: null },
        select: {
          stage: true,
          finalAmount: true,
          offeredAmount: true,
          barterValue: true,
        },
      }),
      this.prisma.payment.findMany({
        where: { collaboration: { workspaceId, deletedAt: null } },
        include: { transactions: true },
      }),
    ]);

    let bookedRevenue = 0;
    let barterValue = 0;
    for (const deal of collaborations) {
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

    let receivedRevenue = 0;
    let outstandingRevenue = 0;
    let monthlyRevenue = 0;
    let overdueAmount = 0;
    let overdueCount = 0;

    for (const p of payments) {
      const total = Number(p.totalAmount);
      const tds = Number(p.tdsAmount);
      const netReceivable = Math.max(0, total - tds);
      const received = p.transactions.reduce(
        (sum, t) => sum + Number(t.amount),
        0,
      );
      const outstanding = Math.max(0, netReceivable - received);

      receivedRevenue += received;
      outstandingRevenue += outstanding;

      for (const tx of p.transactions) {
        if (tx.paidAt >= monthStart) {
          monthlyRevenue += Number(tx.amount);
        }
      }

      const isOverdue =
        outstanding > 0 &&
        (p.status === PaymentStatus.OVERDUE ||
          (p.dueDate !== null && p.dueDate < now));
      if (isOverdue) {
        overdueAmount += outstanding;
        overdueCount += 1;
      }
    }

    return {
      bookedRevenue,
      receivedRevenue,
      outstandingRevenue,
      monthlyRevenue,
      overdueAmount,
      barterValue,
      overdueCount,
    };
  }

  async listPayments(workspaceId: string): Promise<PaymentDto[]> {
    const payments = await this.prisma.payment.findMany({
      where: { collaboration: { workspaceId, deletedAt: null } },
      include: {
        collaboration: {
          select: {
            id: true,
            title: true,
            brand: { select: { name: true } },
          },
        },
        transactions: { orderBy: { paidAt: 'desc' } },
      },
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
    });

    return payments.map((p) => this.serializePayment(p));
  }

  async createPayment(
    workspaceId: string,
    userId: string,
    dto: CreatePaymentDto,
  ): Promise<PaymentDto> {
    const collab = await this.prisma.collaboration.findFirst({
      where: { id: dto.collaborationId, workspaceId, deletedAt: null },
      include: { brand: { select: { name: true } } },
    });
    if (!collab) {
      throw new BadRequestException('Collaboration not found in this workspace');
    }

    const dueDate = dto.dueDate
      ? new Date(dto.dueDate)
      : dto.paymentTermsDay
        ? new Date(Date.now() + dto.paymentTermsDay * 24 * 60 * 60 * 1000)
        : null;

    const advance = dto.advanceAmount ?? 0;
    const tds = dto.tdsAmount ?? 0;
    const initialStatus = computePaymentStatus(
      dto.totalAmount,
      tds,
      advance,
      dueDate,
      PaymentStatus.PENDING,
    );

    const created = await this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          collaborationId: dto.collaborationId,
          totalAmount: dto.totalAmount,
          tdsAmount: tds,
          gstAmount: dto.gstAmount ?? 0,
          currency: dto.currency || collab.currency || 'INR',
          paymentTermsDay: dto.paymentTermsDay,
          dueDate,
          status: initialStatus,
          notes: dto.notes?.trim(),
          ...(advance > 0
            ? {
                transactions: {
                  create: {
                    amount: advance,
                    paidAt: new Date(),
                    reference: dto.advanceReference?.trim() || 'Advance payment',
                  },
                },
              }
            : {}),
        },
        include: {
          collaboration: {
            select: {
              id: true,
              title: true,
              brand: { select: { name: true } },
            },
          },
          transactions: { orderBy: { paidAt: 'desc' } },
        },
      });

      await tx.activityLog.create({
        data: {
          workspaceId,
          userId,
          entityType: 'PAYMENT',
          entityId: payment.id,
          action: `Created payment record (${dto.currency || 'INR'} ${dto.totalAmount}) for "${collab.title}"`,
        },
      });

      return payment;
    });

    return this.serializePayment(created);
  }

  async recordTransaction(
    workspaceId: string,
    userId: string,
    paymentId: string,
    dto: RecordTransactionDto,
  ): Promise<PaymentDto> {
    const existing = await this.prisma.payment.findFirst({
      where: {
        id: paymentId,
        collaboration: { workspaceId, deletedAt: null },
      },
      include: {
        collaboration: {
          select: {
            id: true,
            title: true,
            stage: true,
            brand: { select: { name: true } },
          },
        },
        transactions: true,
      },
    });

    if (!existing) {
      throw new NotFoundException('Payment record not found');
    }

    if (dto.idempotencyKey) {
      const dup = await this.prisma.paymentTransaction.findUnique({
        where: { idempotencyKey: dto.idempotencyKey },
      });
      if (dup) {
        return this.serializePayment(existing);
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.paymentTransaction.create({
        data: {
          paymentId,
          amount: dto.amount,
          paidAt: dto.paidAt ? new Date(dto.paidAt) : new Date(),
          reference: dto.reference?.trim(),
          receiptUrl: dto.receiptUrl?.trim(),
          idempotencyKey: dto.idempotencyKey,
        },
      });

      const allTransactions = await tx.paymentTransaction.findMany({
        where: { paymentId },
        orderBy: { paidAt: 'desc' },
      });

      const totalReceived = allTransactions.reduce(
        (sum, t) => sum + Number(t.amount),
        0,
      );
      const nextStatus = computePaymentStatus(
        Number(existing.totalAmount),
        Number(existing.tdsAmount),
        totalReceived,
        existing.dueDate,
        existing.status,
      );

      const updatedPayment = await tx.payment.update({
        where: { id: paymentId },
        data: { status: nextStatus },
        include: {
          collaboration: {
            select: {
              id: true,
              title: true,
              brand: { select: { name: true } },
            },
          },
          transactions: { orderBy: { paidAt: 'desc' } },
        },
      });

      if (
        nextStatus === PaymentStatus.PAID &&
        existing.collaboration.stage === CollaborationStage.PAYMENT_PENDING
      ) {
        await tx.collaboration.update({
          where: { id: existing.collaboration.id },
          data: { stage: CollaborationStage.COMPLETED },
        });
      }

      await tx.activityLog.create({
        data: {
          workspaceId,
          userId,
          entityType: 'PAYMENT',
          entityId: paymentId,
          action: `Recorded payment of ${existing.currency} ${dto.amount} for "${existing.collaboration.title}" (${nextStatus})`,
        },
      });

      return updatedPayment;
    });

    return this.serializePayment(updated);
  }

  async listInvoices(workspaceId: string): Promise<InvoiceDto[]> {
    const invoices = await this.prisma.invoice.findMany({
      where: { workspaceId },
      include: {
        collaboration: {
          select: {
            id: true,
            title: true,
            brand: { select: { name: true } },
          },
        },
        items: true,
      },
      orderBy: { issuedAt: 'desc' },
    });

    return invoices.map((inv) => this.serializeInvoice(inv));
  }

  async createInvoice(
    workspaceId: string,
    userId: string,
    dto: CreateInvoiceDto,
  ): Promise<InvoiceDto> {
    const collab = await this.prisma.collaboration.findFirst({
      where: { id: dto.collaborationId, workspaceId, deletedAt: null },
      include: { brand: { select: { name: true } } },
    });
    if (!collab) {
      throw new BadRequestException('Collaboration not found in this workspace');
    }

    const subtotal = dto.items.reduce(
      (sum, item) => sum + (item.quantity ?? 1) * item.unitPrice,
      0,
    );
    const taxAmount = dto.taxAmount ?? 0;
    const tdsAmount = dto.tdsAmount ?? 0;
    const totalAmount = Math.max(0, subtotal + taxAmount - tdsAmount);

    const existingCount = await this.prisma.invoice.count({
      where: { workspaceId },
    });
    const year = new Date().getFullYear();
    const invoiceNumber =
      dto.invoiceNumber?.trim() ||
      `INV-${year}-${String(existingCount + 1).padStart(4, '0')}`;

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const invoice = await tx.invoice.create({
          data: {
            workspaceId,
            collaborationId: dto.collaborationId,
            invoiceNumber,
            subtotal,
            taxAmount,
            tdsAmount,
            totalAmount,
            currency: dto.currency || collab.currency || 'INR',
            issuedAt: dto.issuedAt ? new Date(dto.issuedAt) : new Date(),
            dueDate: new Date(dto.dueDate),
            status: InvoiceStatus.SENT,
            items: {
              create: dto.items.map((item) => {
                const qty = item.quantity ?? 1;
                return {
                  description: item.description.trim(),
                  quantity: qty,
                  unitPrice: item.unitPrice,
                  lineTotal: qty * item.unitPrice,
                };
              }),
            },
          },
          include: {
            collaboration: {
              select: {
                id: true,
                title: true,
                brand: { select: { name: true } },
              },
            },
            items: true,
          },
        });

        await tx.payment.updateMany({
          where: {
            collaborationId: dto.collaborationId,
            status: PaymentStatus.NOT_INVOICED,
          },
          data: { status: PaymentStatus.INVOICE_SENT },
        });

        await tx.activityLog.create({
          data: {
            workspaceId,
            userId,
            entityType: 'INVOICE',
            entityId: invoice.id,
            action: `Generated invoice ${invoice.invoiceNumber} for "${collab.title}"`,
          },
        });

        return invoice;
      });

      return this.serializeInvoice(created);
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        throw new ConflictException(
          `Invoice number ${invoiceNumber} already exists in this workspace`,
        );
      }
      throw err;
    }
  }

  async updateInvoiceStatus(
    workspaceId: string,
    invoiceId: string,
    dto: UpdateInvoiceStatusDto,
  ): Promise<InvoiceDto> {
    const existing = await this.prisma.invoice.findFirst({
      where: { id: invoiceId, workspaceId },
    });
    if (!existing) {
      throw new NotFoundException('Invoice not found');
    }

    const updated = await this.prisma.invoice.update({
      where: { id: invoiceId },
      data: { status: dto.status },
      include: {
        collaboration: {
          select: {
            id: true,
            title: true,
            brand: { select: { name: true } },
          },
        },
        items: true,
      },
    });

    return this.serializeInvoice(updated);
  }

  private serializePayment(p: {
    id: string;
    collaborationId: string;
    totalAmount: Prisma.Decimal;
    tdsAmount: Prisma.Decimal;
    gstAmount: Prisma.Decimal;
    currency: string;
    paymentTermsDay: number | null;
    dueDate: Date | null;
    status: PaymentStatus;
    notes: string | null;
    createdAt: Date;
    collaboration: {
      title: string;
      brand: { name: string };
    };
    transactions: Array<{
      id: string;
      paymentId: string;
      amount: Prisma.Decimal;
      paidAt: Date;
      reference: string | null;
      receiptUrl: string | null;
    }>;
  }): PaymentDto {
    const totalAmount = Number(p.totalAmount);
    const tdsAmount = Number(p.tdsAmount);
    const gstAmount = Number(p.gstAmount);
    const receivedAmount = p.transactions.reduce(
      (sum, t) => sum + Number(t.amount),
      0,
    );
    const netReceivable = Math.max(0, totalAmount - tdsAmount);
    const outstandingAmount = Math.max(0, netReceivable - receivedAmount);

    return {
      id: p.id,
      collaborationId: p.collaborationId,
      collaborationTitle: p.collaboration.title,
      brandName: p.collaboration.brand.name,
      totalAmount,
      tdsAmount,
      gstAmount,
      receivedAmount,
      outstandingAmount,
      currency: p.currency,
      paymentTermsDay: p.paymentTermsDay,
      dueDate: p.dueDate ? p.dueDate.toISOString() : null,
      status: computePaymentStatus(
        totalAmount,
        tdsAmount,
        receivedAmount,
        p.dueDate,
        p.status,
      ),
      notes: p.notes,
      transactions: p.transactions.map((t) => ({
        id: t.id,
        paymentId: t.paymentId,
        amount: Number(t.amount),
        paidAt: t.paidAt.toISOString(),
        reference: t.reference,
        receiptUrl: t.receiptUrl,
      })),
      createdAt: p.createdAt.toISOString(),
    };
  }

  private serializeInvoice(inv: {
    id: string;
    workspaceId: string;
    collaborationId: string;
    invoiceNumber: string;
    subtotal: Prisma.Decimal;
    taxAmount: Prisma.Decimal;
    tdsAmount: Prisma.Decimal;
    totalAmount: Prisma.Decimal;
    currency: string;
    issuedAt: Date;
    dueDate: Date;
    status: InvoiceStatus;
    collaboration: {
      title: string;
      brand: { name: string };
    };
    items: Array<{
      id: string;
      description: string;
      quantity: number;
      unitPrice: Prisma.Decimal;
      lineTotal: Prisma.Decimal;
    }>;
  }): InvoiceDto {
    return {
      id: inv.id,
      workspaceId: inv.workspaceId,
      collaborationId: inv.collaborationId,
      collaborationTitle: inv.collaboration.title,
      brandName: inv.collaboration.brand.name,
      invoiceNumber: inv.invoiceNumber,
      subtotal: Number(inv.subtotal),
      taxAmount: Number(inv.taxAmount),
      tdsAmount: Number(inv.tdsAmount),
      totalAmount: Number(inv.totalAmount),
      currency: inv.currency,
      issuedAt: inv.issuedAt.toISOString(),
      dueDate: inv.dueDate.toISOString(),
      status: inv.status,
      items: inv.items.map((item) => ({
        id: item.id,
        description: item.description,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
        lineTotal: Number(item.lineTotal),
      })),
    };
  }
}
