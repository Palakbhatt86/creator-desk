import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  MinLength,
} from 'class-validator';
import {
  FollowUpStatus,
  ReminderChannel,
  UsageRightType,
} from '@creator-desk/database';

export class CreateFollowUpDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  collaborationId!: string;

  @ApiProperty({ example: "Brand hasn't approved the draft" })
  @IsString()
  @MinLength(2)
  reason!: string;

  @ApiPropertyOptional({ example: 'Ping Riya on WhatsApp and email' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiProperty()
  @IsDateString()
  scheduledAt!: string;
}

export class UpdateFollowUpDto {
  @ApiProperty({ enum: FollowUpStatus })
  @IsEnum(FollowUpStatus)
  status!: FollowUpStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  scheduledAt?: string;
}

export class CreateReminderDto {
  @ApiProperty({ example: 'Submit skincare reel draft' })
  @IsString()
  @MinLength(2)
  title!: string;

  @ApiPropertyOptional({ example: 'Mamaearth deadline at 4:00 PM' })
  @IsOptional()
  @IsString()
  message?: string;

  @ApiProperty()
  @IsDateString()
  scheduledAt!: string;

  @ApiPropertyOptional({ enum: ReminderChannel, default: ReminderChannel.IN_APP })
  @IsOptional()
  @IsEnum(ReminderChannel)
  channel?: ReminderChannel;
}

export class SnoozeReminderDto {
  @ApiPropertyOptional({
    example: 60,
    description: 'Minutes to snooze (e.g. 30, 60, 1440)',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  minutes?: number;

  @ApiPropertyOptional({ description: 'Custom ISO date to snooze until' })
  @IsOptional()
  @IsDateString()
  snoozedUntil?: string;
}

export class CreateUsageRightDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  collaborationId!: string;

  @ApiProperty({ enum: UsageRightType, default: UsageRightType.PAID_ADS })
  @IsEnum(UsageRightType)
  type!: UsageRightType;

  @ApiProperty()
  @IsDateString()
  startDate!: string;

  @ApiProperty()
  @IsDateString()
  expiryDate!: string;

  @ApiPropertyOptional({ type: [String], example: ['Instagram', 'Meta Ads'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  platforms?: string[];

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  whitelisting?: boolean;

  @ApiPropertyOptional({ example: 30 })
  @IsOptional()
  @IsInt()
  @Min(0)
  exclusivityDays?: number;

  @ApiPropertyOptional({ example: 8000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  renewalFee?: number;
}
