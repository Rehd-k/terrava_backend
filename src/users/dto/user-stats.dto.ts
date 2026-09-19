import { ApiProperty } from '@nestjs/swagger';

export class UserStatsDto {
  @ApiProperty()
  listings!: number;

  @ApiProperty()
  live!: number;

  @ApiProperty()
  inReview!: number;

  @ApiProperty()
  saved!: number;
}
