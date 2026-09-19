import { ApiProperty } from '@nestjs/swagger';

export class SavedStatusDto {
  @ApiProperty()
  saved!: boolean;
}
