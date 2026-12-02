import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDate, IsNumber, Max, Min } from 'class-validator';

export class PresenceAttestationDto {
  @ApiProperty({ example: 5.0377 })
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  presenceLatitude!: number;

  @ApiProperty({ example: 7.9128 })
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  presenceLongitude!: number;

  @ApiProperty({ example: 12.5, description: 'Horizontal accuracy in meters' })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  presenceAccuracyMeters!: number;

  @ApiProperty({ example: '2026-09-26T19:00:00.000Z' })
  @Type(() => Date)
  @IsDate()
  presenceCapturedAt!: Date;
}
