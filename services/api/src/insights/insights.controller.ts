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
import { AskAiDto, CreateProductDto } from './dto/insights.dto';
import { InsightsService } from './insights.service';

@ApiTags('Insights (PR & Barter, Analytics & AI Assistant)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, WorkspaceGuard)
@Controller('workspaces/:workspaceId')
export class InsightsController {
  constructor(private readonly insightsService: InsightsService) {}

  @Get('products')
  @ApiOperation({ summary: 'List PR packages, gifted items, and barter products' })
  listProducts(@Param('workspaceId', ParseUUIDPipe) workspaceId: string) {
    return this.insightsService.listProducts(workspaceId);
  }

  @Post('products')
  @WorkspaceRoles(
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MANAGER,
    WorkspaceRole.EDITOR,
  )
  @ApiOperation({ summary: 'Log a PR package or barter product delivery' })
  createProduct(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateProductDto,
  ) {
    return this.insightsService.createProduct(workspaceId, user.id, dto);
  }

  @Patch('products/:productId/deliver')
  @WorkspaceRoles(
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MANAGER,
    WorkspaceRole.EDITOR,
  )
  @ApiOperation({ summary: 'Toggle delivered status on a PR/barter product' })
  markDelivered(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
  ) {
    return this.insightsService.markProductDelivered(workspaceId, productId);
  }

  @Get('analytics')
  @ApiOperation({ summary: 'Get creator business analytics (top brands, monthly trend, negotiation uplift, ageing)' })
  getAnalytics(@Param('workspaceId', ParseUUIDPipe) workspaceId: string) {
    return this.insightsService.getAnalytics(workspaceId);
  }

  @Post('ai/ask')
  @ApiOperation({ summary: 'Ask the workspace-scoped AI Creator Assistant a business question' })
  askAssistant(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Body() dto: AskAiDto,
  ) {
    return this.insightsService.askAssistant(workspaceId, dto.question);
  }
}
