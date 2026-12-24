import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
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
  CreateCreatorProfileDto,
  CreateWorkspaceDto,
} from './dto/workspace.dto';
import { WorkspacesService } from './workspaces.service';

@ApiTags('Workspaces')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('workspaces')
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Get()
  @ApiOperation({ summary: 'List all workspaces the current user belongs to' })
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.workspacesService.listForUser(user.id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new Creator or Agency workspace' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateWorkspaceDto,
  ) {
    return this.workspacesService.createWorkspace(user.id, user.name, dto);
  }

  @Get(':workspaceId')
  @UseGuards(WorkspaceGuard)
  @ApiOperation({ summary: 'Get workspace details, members, and creator profiles' })
  getOne(@Param('workspaceId', ParseUUIDPipe) workspaceId: string) {
    return this.workspacesService.getById(workspaceId);
  }

  @Get(':workspaceId/creator-profiles')
  @UseGuards(WorkspaceGuard)
  @ApiOperation({ summary: 'List creator profiles in a workspace' })
  listCreatorProfiles(@Param('workspaceId', ParseUUIDPipe) workspaceId: string) {
    return this.workspacesService.listCreatorProfiles(workspaceId);
  }

  @Post(':workspaceId/creator-profiles')
  @UseGuards(WorkspaceGuard)
  @WorkspaceRoles(
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MANAGER,
  )
  @ApiOperation({ summary: 'Add a creator profile to a workspace' })
  createCreatorProfile(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Body() dto: CreateCreatorProfileDto,
  ) {
    return this.workspacesService.createCreatorProfile(workspaceId, dto);
  }
}
