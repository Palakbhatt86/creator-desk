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
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  ContentStatus,
  ScriptKind,
  SocialPlatform,
} from '@creator-desk/database';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { WorkspaceGuard } from '../common/guards/workspace.guard';
import { ContentService } from './content.service';
import {
  CreateContentItemDto,
  CreateContentSeriesDto,
  CreateScriptDto,
  UpdateContentItemDto,
  UpdateScriptDto,
} from './dto/content.dto';

@ApiTags('Content Studio & Scripts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, WorkspaceGuard)
@Controller('workspaces/:workspaceId')
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  @Get('content')
  @ApiOperation({ summary: 'List content items in the workspace' })
  listContent(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Query('status') status?: ContentStatus,
    @Query('platform') platform?: SocialPlatform,
    @Query('category') category?: string,
    @Query('seriesId') seriesId?: string,
    @Query('search') search?: string,
  ) {
    return this.contentService.listContent(workspaceId, {
      status,
      platform,
      category,
      seriesId,
      search,
    });
  }

  @Post('content')
  @ApiOperation({ summary: 'Create a content idea or scheduled post' })
  createContent(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Body() dto: CreateContentItemDto,
  ) {
    return this.contentService.createContent(workspaceId, dto);
  }

  @Patch('content/:id')
  @ApiOperation({ summary: 'Update a content item, status, schedule, or metrics' })
  updateContent(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateContentItemDto,
  ) {
    return this.contentService.updateContent(workspaceId, id, dto);
  }

  @Delete('content/:id')
  @ApiOperation({ summary: 'Archive/delete a content item' })
  deleteContent(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.contentService.deleteContent(workspaceId, id);
  }

  @Get('content/calendar')
  @ApiOperation({ summary: 'Get unified calendar items (content, deliverables, tasks)' })
  getCalendar(@Param('workspaceId', ParseUUIDPipe) workspaceId: string) {
    return this.contentService.getCalendarEvents(workspaceId);
  }

  @Get('content-series')
  @ApiOperation({ summary: 'List recurring content series' })
  listSeries(@Param('workspaceId', ParseUUIDPipe) workspaceId: string) {
    return this.contentService.listSeries(workspaceId);
  }

  @Post('content-series')
  @ApiOperation({ summary: 'Create a recurring content series' })
  createSeries(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Body() dto: CreateContentSeriesDto,
  ) {
    return this.contentService.createSeries(workspaceId, dto);
  }

  @Delete('content-series/:id')
  @ApiOperation({ summary: 'Delete a content series' })
  deleteSeries(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.contentService.deleteSeries(workspaceId, id);
  }

  @Get('scripts')
  @ApiOperation({ summary: 'List scripts, hooks, captions, and templates' })
  listScripts(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Query('kind') kind?: ScriptKind,
    @Query('search') search?: string,
  ) {
    return this.contentService.listScripts(workspaceId, { kind, search });
  }

  @Post('scripts')
  @ApiOperation({ summary: 'Create a script, hook, caption, or template' })
  createScript(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Body() dto: CreateScriptDto,
  ) {
    return this.contentService.createScript(workspaceId, dto);
  }

  @Patch('scripts/:id')
  @ApiOperation({ summary: 'Update a script document (auto-increments version)' })
  updateScript(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateScriptDto,
  ) {
    return this.contentService.updateScript(workspaceId, id, dto);
  }

  @Delete('scripts/:id')
  @ApiOperation({ summary: 'Delete a script document' })
  deleteScript(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.contentService.deleteScript(workspaceId, id);
  }
}
