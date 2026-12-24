import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  MinLength,
} from 'class-validator';
import { ProductCategory } from '@creator-desk/database';

export class CreateProductDto {
  @ApiProperty({ example: 'Summer Glow PR Box (6 Skincare Products)' })
  @IsString()
  @MinLength(2)
  name!: string;

  @ApiProperty({ enum: ProductCategory, default: ProductCategory.PR_PACKAGE })
  @IsEnum(ProductCategory)
  category!: ProductCategory;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  brandId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  collaborationId?: string;

  @ApiPropertyOptional({ example: 4500 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  estimatedValue?: number;

  @ApiPropertyOptional({ example: 'BLUEDART-8839201' })
  @IsOptional()
  @IsString()
  trackingNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  expectedDeliveryDate?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  postingObligation?: boolean;

  @ApiPropertyOptional({ description: 'Extended PR & Barter tracker fields (qty, MRP, shipping, unboxing, return, URL)' })
  @IsOptional()
  trackerMeta?: Record<string, unknown>;
}

export class AskAiDto {
  @ApiProperty({ example: 'Which brands owe me money?' })
  @IsString()
  @MinLength(2)
  question!: string;
}
