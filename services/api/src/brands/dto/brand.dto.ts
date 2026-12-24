import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { BrandRelationshipStatus } from '@creator-desk/database';

export class CreateBrandContactDto {
  @ApiProperty({ example: 'Riya Mehta' })
  @IsString()
  @MinLength(2)
  name!: string;

  @ApiPropertyOptional({ example: 'Influencer Marketing Manager' })
  @IsOptional()
  @IsString()
  role?: string;

  @ApiPropertyOptional({ example: 'riya@mamaearth.in' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: '+91 98765 43210' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ example: '@riyamehta' })
  @IsOptional()
  @IsString()
  instagram?: string;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isPrimary?: boolean;
}

export class CreateBrandDto {
  @ApiProperty({ example: 'Mamaearth' })
  @IsString()
  @MinLength(2)
  name!: string;

  @ApiPropertyOptional({ example: 'Skincare & Beauty' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ example: 'https://mamaearth.in' })
  @IsOptional()
  @IsString()
  website?: string;

  @ApiPropertyOptional({ example: '@mamaearth.in' })
  @IsOptional()
  @IsString()
  instagramHandle?: string;

  @ApiPropertyOptional({ example: 'XYZ Media Agency' })
  @IsOptional()
  @IsString()
  agencyName?: string;

  @ApiPropertyOptional({
    enum: BrandRelationshipStatus,
    default: BrandRelationshipStatus.ACTIVE,
  })
  @IsOptional()
  @IsEnum(BrandRelationshipStatus)
  relationshipStatus?: BrandRelationshipStatus;

  @ApiPropertyOptional({ example: 'Great brand for skincare reels.' })
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ example: 'Riya Mehta' })
  @IsOptional()
  @IsString()
  contactName?: string;

  @ApiPropertyOptional({ example: 'riya@mamaearth.in' })
  @IsOptional()
  @IsEmail()
  contactEmail?: string;

  @ApiPropertyOptional({ example: '+91 98765 43210' })
  @IsOptional()
  @IsString()
  contactPhone?: string;
}

export class UpdateBrandDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  website?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  instagramHandle?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  agencyName?: string;

  @ApiPropertyOptional({ enum: BrandRelationshipStatus })
  @IsOptional()
  @IsEnum(BrandRelationshipStatus)
  relationshipStatus?: BrandRelationshipStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;
}
