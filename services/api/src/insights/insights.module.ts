import { Module } from '@nestjs/common';
import { InsightsController } from './insights.controller';
import { InsightsService } from './insights.service';
import { WorkspaceGuard } from '../common/guards/workspace.guard';

@Module({
  controllers: [InsightsController],
  providers: [InsightsService, WorkspaceGuard],
  exports: [InsightsService],
})
export class InsightsModule {}
