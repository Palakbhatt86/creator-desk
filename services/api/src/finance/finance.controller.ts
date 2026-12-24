import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { WorkspaceRole } from '@creator-desk/database';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  AuthenticatedUser,
  CurrentUser,
  WorkspaceRoles,
} from '../common/decorators/auth.decorators';
import { WorkspaceGuard } from '../common/guards/workspace.guard';
import {
  CreateInvoiceDto,
  CreatePaymentDto,
  RecordTransactionDto,
  UpdateInvoiceStatusDto,
} from './dto/finance.dto';
import { FinanceService } from './finance.service';

@ApiTags('Finance (Payments & Invoices)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, WorkspaceGuard)
@Controller('workspaces/:workspaceId')
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  @Get('finance/summary')
  @ApiOperation({ summary: 'Get cash booked, received, outstanding, monthly revenue, and separate barter value' })
  getSummary(@Param('workspaceId', ParseUUIDPipe) workspaceId: string) {
    return this.financeService.getSummary(workspaceId);
  }

  @Get('payments')
  @ApiOperation({ summary: 'List all payment records and transactions in a workspace' })
  listPayments(@Param('workspaceId', ParseUUIDPipe) workspaceId: string) {
    return this.financeService.listPayments(workspaceId);
  }

  @Post('payments')
  @WorkspaceRoles(
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MANAGER,
  )
  @ApiOperation({ summary: 'Create a payment schedule for a collaboration (with optional upfront advance)' })
  createPayment(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreatePaymentDto,
  ) {
    return this.financeService.createPayment(workspaceId, user.id, dto);
  }

  @Post('payments/:paymentId/transactions')
  @WorkspaceRoles(
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MANAGER,
  )
  @ApiOperation({ summary: 'Record a partial or full payment transaction' })
  recordTransaction(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('paymentId', ParseUUIDPipe) paymentId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RecordTransactionDto,
  ) {
    return this.financeService.recordTransaction(
      workspaceId,
      user.id,
      paymentId,
      dto,
    );
  }

  @Get('invoices')
  @ApiOperation({ summary: 'List invoices in a workspace' })
  listInvoices(@Param('workspaceId', ParseUUIDPipe) workspaceId: string) {
    return this.financeService.listInvoices(workspaceId);
  }

  @Post('invoices')
  @WorkspaceRoles(
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MANAGER,
  )
  @ApiOperation({ summary: 'Generate an invoice with line items, GST, and TDS' })
  createInvoice(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateInvoiceDto,
  ) {
    return this.financeService.createInvoice(workspaceId, user.id, dto);
  }

  @Patch('invoices/:invoiceId/status')
  @WorkspaceRoles(
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MANAGER,
  )
  @ApiOperation({ summary: 'Update invoice status' })
  updateInvoiceStatus(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('invoiceId', ParseUUIDPipe) invoiceId: string,
    @Body() dto: UpdateInvoiceStatusDto,
  ) {
    return this.financeService.updateInvoiceStatus(workspaceId, invoiceId, dto);
  }
}
