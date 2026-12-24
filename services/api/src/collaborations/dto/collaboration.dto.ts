import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import {
  CollaborationStage,
  CollaborationType,
  DeliverableStatus,
  DeliverableType,
  SocialPlatform,
} from '@creator-desk/database';

export class CreateDeliverableDto {
  @ApiProperty({ example: 'Summer Skincare 60s Collab Reel' })
  @IsString()
  @MinLength(2)
  title!: string;

  @ApiProperty({ enum: DeliverableType, default: DeliverableType.INSTAGRAM_REEL })
  @IsEnum(DeliverableType)
  type!: DeliverableType;

  @ApiPropertyOptional({ enum: SocialPlatform, default: SocialPlatform.INSTAGRAM })
  @IsOptional()
  @IsEnum(SocialPlatform)
  platform?: SocialPlatform;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  quantity?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  scriptDeadline?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  shootDeadline?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  submissionDeadline?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  approvalDeadline?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  publishDeadline?: string;
}

export class UpdateDeliverableDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  title?: string;

  @ApiPropertyOptional({ enum: DeliverableType })
  @IsOptional()
  @IsEnum(DeliverableType)
  type?: DeliverableType;

  @ApiPropertyOptional({ enum: DeliverableStatus })
  @IsOptional()
  @IsEnum(DeliverableStatus)
  status?: DeliverableStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(1)
  quantity?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  scriptDeadline?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  shootDeadline?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  submissionDeadline?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  approvalDeadline?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  publishDeadline?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  draftUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  liveUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  brandFeedback?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Min(0)
  revisionCount?: number;
}

export class CreateCollaborationDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  brandId!: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  creatorProfileId?: string;

  @ApiProperty({ example: 'Summer Skincare Launch' })
  @IsString()
  @MinLength(2)
  title!: string;

  @ApiPropertyOptional({ enum: CollaborationType, default: CollaborationType.PAID })
  @IsOptional()
  @IsEnum(CollaborationType)
  type?: CollaborationType;

  @ApiPropertyOptional({ enum: SocialPlatform, default: SocialPlatform.INSTAGRAM })
  @IsOptional()
  @IsEnum(SocialPlatform)
  platform?: SocialPlatform;

  @ApiPropertyOptional({ enum: CollaborationStage, default: CollaborationStage.INQUIRY })
  @IsOptional()
  @IsEnum(CollaborationStage)
  stage?: CollaborationStage;

  @ApiPropertyOptional({ example: 5000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  offeredAmount?: number;

  @ApiPropertyOptional({ example: 6500 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  finalAmount?: number;

  @ApiPropertyOptional({ example: 2000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  barterValue?: number;

  @ApiPropertyOptional({ example: 'INR' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  brief?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ example: 'COL001' })
  @IsOptional()
  @IsString()
  collabCode?: string;

  @ApiPropertyOptional({ description: 'Extended Master Tracker fields (source, form URL, counts, dates)' })
  @IsOptional()
  trackerMeta?: Record<string, unknown>;

  @ApiPropertyOptional({ type: [CreateDeliverableDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateDeliverableDto)
  deliverables?: CreateDeliverableDto[];
}

export class UpdateCollaborationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  title?: string;

  @ApiPropertyOptional({ enum: CollaborationType })
  @IsOptional()
  @IsEnum(CollaborationType)
  type?: CollaborationType;

  @ApiPropertyOptional({ enum: SocialPlatform })
  @IsOptional()
  @IsEnum(SocialPlatform)
  platform?: SocialPlatform;

  @ApiPropertyOptional({ enum: CollaborationStage })
  @IsOptional()
  @IsEnum(CollaborationStage)
  stage?: CollaborationStage;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  offeredAmount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  finalAmount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  barterValue?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  brief?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  collabCode?: string;

  @ApiPropertyOptional()
  @IsOptional()
  trackerMeta?: Record<string, unknown>;
}
