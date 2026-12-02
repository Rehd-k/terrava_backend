import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class StartRoommateConversationDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  userId!: string;
}

export class CreateConversationDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  listingId!: string;

  @ApiPropertyOptional({
    description: 'Optional first inquiry message',
    maxLength: 4000,
  })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(4000)
  message?: string;
}
