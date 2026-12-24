import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MinLength } from 'class-validator';
import { WorkspaceType } from '@creator-desk/database';

export class CreateWorkspaceDto {
  @ApiProperty({ example: 'Spark Talent Agency' })
  @IsString()
  @MinLength(2)
  name!: string;

  @ApiProperty({ enum: WorkspaceType, default: WorkspaceType.CREATOR })
  @IsEnum(WorkspaceType)
  type!: WorkspaceType;

  @ApiPropertyOptional({ example: 'INR', default: 'INR' })
  @IsOptional()
  @IsString()
  currency?: string;

  @ApiPropertyOptional({ example: 'Asia/Kolkata', default: 'Asia/Kolkata' })
  @IsOptional()
  @IsString()
  timezone?: string;
}

export class CreateCreatorProfileDto {
  @ApiProperty({ example: 'Palak Creates' })
  @IsString()
  @MinLength(2)
  displayName!: string;

  @ApiPropertyOptional({ example: 'Skincare & Lifestyle' })
  @IsOptional()
  @IsString()
  niche?: string;

  @ApiPropertyOptional({ example: 'Beauty, skincare & everyday aesthetics.' })
  @IsOptional()
  @IsString()
  bio?: string;
}
