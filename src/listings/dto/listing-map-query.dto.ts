import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
} from 'class-validator';
import { PropertyType, TransactionType } from '../../generated/client.js';

export class ListingMapQueryDto {
  @ApiProperty({ example: 33.9 })
  @Type(() => Number)
  @IsNumber()
  minLat!: number;

  @ApiProperty({ example: 34.2 })
  @Type(() => Number)
  @IsNumber()
  maxLat!: number;

  @ApiProperty({ example: -118.6 })
  @Type(() => Number)
  @IsNumber()
  minLng!: number;

  @ApiProperty({ example: -118.3 })
  @Type(() => Number)
  @IsNumber()
  maxLng!: number;

  @ApiPropertyOptional({ enum: TransactionType, isArray: true })
  @IsOptional()
  @Transform(({ value }) => {
    if (value == null || value === '') return undefined;
    return Array.isArray(value) ? value : String(value).split(',');
  })
  @IsEnum(TransactionType, { each: true })
  transactionTypes?: TransactionType[];

  @ApiPropertyOptional({ enum: TransactionType })
  @IsOptional()
  @IsEnum(TransactionType)
  transactionType?: TransactionType;

  @ApiPropertyOptional({ enum: PropertyType })
  @IsOptional()
  @IsEnum(PropertyType)
  propertyType?: PropertyType;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minPrice?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxPrice?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  bedrooms?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  bathrooms?: number;

  @ApiPropertyOptional({
    description: 'Free-text filter over title/city/address',
  })
  @IsOptional()
  @IsString()
  @MinLength(1)
  q?: string;

  @ApiPropertyOptional({ default: 200, maximum: 200 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(200)
  limit?: number;
}
