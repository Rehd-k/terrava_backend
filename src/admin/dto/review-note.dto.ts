import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class ReviewNoteDto {
  @ApiProperty({ example: 'Add a clearer photo of the living room.' })
  @IsString()
  @MinLength(3)
  @MaxLength(2000)
  note!: string;
}
