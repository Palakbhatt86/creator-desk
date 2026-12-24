import { Module } from '@nestjs/common';
import { WorkflowController } from './workflow.controller';
import { WorkflowService } from './workflow.service';
import { WorkspaceGuard } from '../common/guards/workspace.guard';

@Module({
  controllers: [WorkflowController],
  providers: [WorkflowService, WorkspaceGuard],
  exports: [WorkflowService],
})
export class WorkflowModule {}
