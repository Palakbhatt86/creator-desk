import { Module } from '@nestjs/common';
import { BrandsController } from './brands.controller';
import { BrandsService } from './brands.service';
import { WorkspaceGuard } from '../common/guards/workspace.guard';

@Module({
  controllers: [BrandsController],
  providers: [BrandsService, WorkspaceGuard],
  exports: [BrandsService],
})
export class BrandsModule {}
