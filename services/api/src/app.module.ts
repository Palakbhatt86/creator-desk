import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { join } from 'path';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { WorkspacesModule } from './workspaces/workspaces.module';
import { BrandsModule } from './brands/brands.module';
import { CollaborationsModule } from './collaborations/collaborations.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { FinanceModule } from './finance/finance.module';
import { WorkflowModule } from './workflow/workflow.module';
import { InsightsModule } from './insights/insights.module';
import { ContentModule } from './content/content.module';
import { HealthController } from './health/health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        join(process.cwd(), '.env'),
        join(process.cwd(), '../../.env'),
      ],
    }),
    PrismaModule,
    AuthModule,
    WorkspacesModule,
    BrandsModule,
    CollaborationsModule,
    DashboardModule,
    FinanceModule,
    WorkflowModule,
    InsightsModule,
    ContentModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
