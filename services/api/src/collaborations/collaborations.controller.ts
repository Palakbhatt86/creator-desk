import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import {
  CollaborationStage,
  CollaborationType,
  WorkspaceRole,
} from '@creator-desk/database';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  AuthenticatedUser,
  CurrentUser,
  WorkspaceRoles,
} from '../common/decorators/auth.decorators';
import { WorkspaceGuard } from '../common/guards/workspace.guard';
import { CollaborationsService } from './collaborations.service';
import {
  CreateCollaborationDto,
  CreateDeliverableDto,
  UpdateCollaborationDto,
  UpdateDeliverableDto,
} from './dto/collaboration.dto';

@ApiTags('Collaborations & Deliverables')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, WorkspaceGuard)
@Controller('workspaces/:workspaceId/collaborations')
export class CollaborationsController {
  constructor(private readonly collaborationsService: CollaborationsService) {}

  @Get()
  @ApiOperation({ summary: 'List collaborations with optional stage, type, brand, and search filters' })
  @ApiQuery({ name: 'stage', required: false, enum: CollaborationStage })
  @ApiQuery({ name: 'type', required: false, enum: CollaborationType })
  @ApiQuery({ name: 'brandId', required: false })
  @ApiQuery({ name: 'search', required: false })
  list(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Query('stage') stage?: CollaborationStage,
    @Query('type') type?: CollaborationType,
    @Query('brandId') brandId?: string,
    @Query('search') search?: string,
  ) {
    return this.collaborationsService.list(workspaceId, {
      stage,
      type,
      brandId,
      search,
    });
  }

  @Post()
  @WorkspaceRoles(
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MANAGER,
    WorkspaceRole.EDITOR,
  )
  @ApiOperation({ summary: 'Create a collaboration deal with optional deliverables' })
  create(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateCollaborationDto,
  ) {
    return this.collaborationsService.create(workspaceId, user.id, dto);
  }

  @Get(':collaborationId')
  @ApiOperation({ summary: 'Get collaboration details, brand contacts, and deliverables' })
  getOne(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('collaborationId', ParseUUIDPipe) collaborationId: string,
  ) {
    return this.collaborationsService.getById(workspaceId, collaborationId);
  }

  @Patch(':collaborationId')
  @WorkspaceRoles(
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MANAGER,
    WorkspaceRole.EDITOR,
  )
  @ApiOperation({ summary: 'Update collaboration fields or move pipeline stage' })
  update(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('collaborationId', ParseUUIDPipe) collaborationId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateCollaborationDto,
  ) {
    return this.collaborationsService.update(
      workspaceId,
      user.id,
      collaborationId,
      dto,
    );
  }

  @Delete(':collaborationId')
  @WorkspaceRoles(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
  @ApiOperation({ summary: 'Soft-delete a collaboration' })
  remove(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('collaborationId', ParseUUIDPipe) collaborationId: string,
  ) {
    return this.collaborationsService.remove(workspaceId, collaborationId);
  }

  @Post(':collaborationId/deliverables')
  @WorkspaceRoles(
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MANAGER,
    WorkspaceRole.EDITOR,
  )
  @ApiOperation({ summary: 'Add a deliverable to a collaboration' })
  addDeliverable(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('collaborationId', ParseUUIDPipe) collaborationId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateDeliverableDto,
  ) {
    return this.collaborationsService.addDeliverable(
      workspaceId,
      user.id,
      collaborationId,
      dto,
    );
  }

  @Patch(':collaborationId/deliverables/:deliverableId')
  @WorkspaceRoles(
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MANAGER,
    WorkspaceRole.EDITOR,
  )
  @ApiOperation({ summary: 'Update a deliverable status, deadlines, or links' })
  updateDeliverable(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('collaborationId', ParseUUIDPipe) collaborationId: string,
    @Param('deliverableId', ParseUUIDPipe) deliverableId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateDeliverableDto,
  ) {
    return this.collaborationsService.updateDeliverable(
      workspaceId,
      user.id,
      collaborationId,
      deliverableId,
      dto,
    );
  }

  @Delete(':collaborationId/deliverables/:deliverableId')
  @WorkspaceRoles(
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MANAGER,
  )
  @ApiOperation({ summary: 'Delete a deliverable' })
  removeDeliverable(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('collaborationId', ParseUUIDPipe) collaborationId: string,
    @Param('deliverableId', ParseUUIDPipe) deliverableId: string,
  ) {
    return this.collaborationsService.removeDeliverable(
      workspaceId,
      collaborationId,
      deliverableId,
    );
  }
}
