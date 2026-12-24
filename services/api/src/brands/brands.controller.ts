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
import { BrandRelationshipStatus, WorkspaceRole } from '@creator-desk/database';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  AuthenticatedUser,
  CurrentUser,
  WorkspaceRoles,
} from '../common/decorators/auth.decorators';
import { WorkspaceGuard } from '../common/guards/workspace.guard';
import { BrandsService } from './brands.service';
import {
  CreateBrandContactDto,
  CreateBrandDto,
  UpdateBrandDto,
} from './dto/brand.dto';

@ApiTags('Brands CRM')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, WorkspaceGuard)
@Controller('workspaces/:workspaceId/brands')
export class BrandsController {
  constructor(private readonly brandsService: BrandsService) {}

  @Get()
  @ApiOperation({ summary: 'List brands in a workspace with optional search/status filter' })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'status', required: false, enum: BrandRelationshipStatus })
  list(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Query('search') search?: string,
    @Query('status') status?: BrandRelationshipStatus,
  ) {
    return this.brandsService.list(workspaceId, { search, status });
  }

  @Post()
  @WorkspaceRoles(
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MANAGER,
    WorkspaceRole.EDITOR,
  )
  @ApiOperation({ summary: 'Create a brand and optional primary contact' })
  create(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateBrandDto,
  ) {
    return this.brandsService.create(workspaceId, user.id, dto);
  }

  @Get(':brandId')
  @ApiOperation({ summary: 'Get brand details, contacts, and past collaborations' })
  getOne(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('brandId', ParseUUIDPipe) brandId: string,
  ) {
    return this.brandsService.getById(workspaceId, brandId);
  }

  @Patch(':brandId')
  @WorkspaceRoles(
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MANAGER,
    WorkspaceRole.EDITOR,
  )
  @ApiOperation({ summary: 'Update a brand profile' })
  update(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('brandId', ParseUUIDPipe) brandId: string,
    @Body() dto: UpdateBrandDto,
  ) {
    return this.brandsService.update(workspaceId, brandId, dto);
  }

  @Delete(':brandId')
  @WorkspaceRoles(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
  @ApiOperation({ summary: 'Soft-delete a brand' })
  remove(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('brandId', ParseUUIDPipe) brandId: string,
  ) {
    return this.brandsService.remove(workspaceId, brandId);
  }

  @Post(':brandId/contacts')
  @WorkspaceRoles(
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MANAGER,
    WorkspaceRole.EDITOR,
  )
  @ApiOperation({ summary: 'Add a contact to a brand' })
  addContact(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('brandId', ParseUUIDPipe) brandId: string,
    @Body() dto: CreateBrandContactDto,
  ) {
    return this.brandsService.addContact(workspaceId, brandId, dto);
  }

  @Delete(':brandId/contacts/:contactId')
  @WorkspaceRoles(
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MANAGER,
  )
  @ApiOperation({ summary: 'Remove a brand contact' })
  removeContact(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('brandId', ParseUUIDPipe) brandId: string,
    @Param('contactId', ParseUUIDPipe) contactId: string,
  ) {
    return this.brandsService.removeContact(workspaceId, brandId, contactId);
  }
}
