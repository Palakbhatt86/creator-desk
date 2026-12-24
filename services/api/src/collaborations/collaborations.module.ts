import { Module } from '@nestjs/common';
import { CollaborationsController } from './collaborations.controller';
import { CollaborationsService } from './collaborations.service';
import { WorkspaceGuard } from '../common/guards/workspace.guard';

@Module({
  controllers: [CollaborationsController],
  providers: [CollaborationsService, WorkspaceGuard],
  exports: [CollaborationsService],
})
export class CollaborationsModule {}
