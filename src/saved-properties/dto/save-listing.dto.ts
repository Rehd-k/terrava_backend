import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class SaveListingDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  listingId!: string;
}
