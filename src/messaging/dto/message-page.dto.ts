import { ApiProperty } from '@nestjs/swagger';
import { MessageDto } from './message.dto.js';

export class MessagePageDto {
  @ApiProperty({ type: [MessageDto] })
  items!: MessageDto[];

  @ApiProperty()
  hasMore!: boolean;
}
