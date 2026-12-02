import { ApiProperty } from '@nestjs/swagger';

export class AdminStatsDto {
  @ApiProperty()
  pendingUsers!: number;

  @ApiProperty()
  verifiedUsers!: number;

  @ApiProperty()
  suspendedUsers!: number;

  @ApiProperty()
  pendingListings!: number;

  @ApiProperty()
  liveListings!: number;

  @ApiProperty()
  suspendedListings!: number;

  @ApiProperty()
  reportedRoommates!: number;
}
