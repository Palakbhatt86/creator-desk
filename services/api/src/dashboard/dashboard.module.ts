import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { WorkspaceGuard } from '../common/guards/workspace.guard';

@Module({
  controllers: [DashboardController],
  providers: [DashboardService, WorkspaceGuard],
})
export class DashboardModule {}
