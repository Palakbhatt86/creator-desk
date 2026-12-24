import { Module } from '@nestjs/common';
import { FinanceController } from './finance.controller';
import { FinanceService } from './finance.service';
import { WorkspaceGuard } from '../common/guards/workspace.guard';

@Module({
  controllers: [FinanceController],
  providers: [FinanceService, WorkspaceGuard],
  exports: [FinanceService],
})
export class FinanceModule {}
