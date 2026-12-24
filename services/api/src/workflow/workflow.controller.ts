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
import { ReminderStatus, WorkspaceRole } from '@creator-desk/database';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  AuthenticatedUser,
  CurrentUser,
  WorkspaceRoles,
} from '../common/decorators/auth.decorators';
import { WorkspaceGuard } from '../common/guards/workspace.guard';
import {
  CreateFollowUpDto,
  CreateReminderDto,
  CreateUsageRightDto,
  SnoozeReminderDto,
  UpdateFollowUpDto,
} from './dto/workflow.dto';
import { WorkflowService } from './workflow.service';

@ApiTags('Workflow (Calendar, Reminders, Follow-ups & Usage Rights)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, WorkspaceGuard)
@Controller('workspaces/:workspaceId')
export class WorkflowController {
  constructor(private readonly workflowService: WorkflowService) {}

  @Get('calendar')
  @ApiOperation({ summary: 'Get unified content calendar (deliverables, payment due dates, follow-ups, usage expiries)' })
  getCalendar(@Param('workspaceId', ParseUUIDPipe) workspaceId: string) {
    return this.workflowService.getCalendarEvents(workspaceId);
  }

  @Get('follow-ups')
  @ApiOperation({ summary: 'List all follow-ups in a workspace' })
  listFollowUps(@Param('workspaceId', ParseUUIDPipe) workspaceId: string) {
    return this.workflowService.listFollowUps(workspaceId);
  }

  @Post('follow-ups')
  @WorkspaceRoles(
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MANAGER,
    WorkspaceRole.EDITOR,
  )
  @ApiOperation({ summary: 'Schedule a brand follow-up (auto-creates a smart reminder)' })
  createFollowUp(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateFollowUpDto,
  ) {
    return this.workflowService.createFollowUp(workspaceId, user.id, dto);
  }

  @Patch('follow-ups/:followUpId')
  @WorkspaceRoles(
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MANAGER,
    WorkspaceRole.EDITOR,
  )
  @ApiOperation({ summary: 'Update follow-up status or reschedule' })
  updateFollowUp(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('followUpId', ParseUUIDPipe) followUpId: string,
    @Body() dto: UpdateFollowUpDto,
  ) {
    return this.workflowService.updateFollowUp(workspaceId, followUpId, dto);
  }

  @Get('reminders')
  @ApiOperation({ summary: 'List active smart reminders for the workspace' })
  listReminders(@Param('workspaceId', ParseUUIDPipe) workspaceId: string) {
    return this.workflowService.listReminders(workspaceId);
  }

  @Post('reminders')
  @WorkspaceRoles(
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MANAGER,
    WorkspaceRole.EDITOR,
  )
  @ApiOperation({ summary: 'Create a custom reminder' })
  createReminder(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Body() dto: CreateReminderDto,
  ) {
    return this.workflowService.createReminder(workspaceId, dto);
  }

  @Post('reminders/:reminderId/snooze')
  @ApiOperation({ summary: 'Snooze a reminder by minutes or to a custom date' })
  snoozeReminder(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('reminderId', ParseUUIDPipe) reminderId: string,
    @Body() dto: SnoozeReminderDto,
  ) {
    return this.workflowService.snoozeReminder(workspaceId, reminderId, dto);
  }

  @Post('reminders/:reminderId/complete')
  @ApiOperation({ summary: 'Mark a reminder completed' })
  completeReminder(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('reminderId', ParseUUIDPipe) reminderId: string,
  ) {
    return this.workflowService.resolveReminder(
      workspaceId,
      reminderId,
      ReminderStatus.COMPLETED,
    );
  }

  @Post('reminders/:reminderId/dismiss')
  @ApiOperation({ summary: 'Dismiss a reminder' })
  dismissReminder(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @Param('reminderId', ParseUUIDPipe) reminderId: string,
  ) {
    return this.workflowService.resolveReminder(
      workspaceId,
      reminderId,
      ReminderStatus.DISMISSED,
    );
  }

  @Get('usage-rights')
  @ApiOperation({ summary: 'List usage rights with expiry countdown and renewal flags' })
  listUsageRights(@Param('workspaceId', ParseUUIDPipe) workspaceId: string) {
    return this.workflowService.listUsageRights(workspaceId);
  }

  @Post('usage-rights')
  @WorkspaceRoles(
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MANAGER,
  )
  @ApiOperation({ summary: 'Track ad usage rights (auto-schedules 7d and 1d expiry reminders)' })
  createUsageRight(
    @Param('workspaceId', ParseUUIDPipe) workspaceId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateUsageRightDto,
  ) {
    return this.workflowService.createUsageRight(workspaceId, user.id, dto);
  }
}
