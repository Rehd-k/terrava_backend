import { ApiProperty } from '@nestjs/swagger';
import type { User } from '../../generated/client.js';
import { UserResponseDto } from '../../users/dto/user-response.dto.js';

export class AdminUserDetailDto extends UserResponseDto {
  @ApiProperty()
  listings!: number;

  @ApiProperty()
  liveListings!: number;

  @ApiProperty()
  pendingListings!: number;

  static fromUser(
    user: User,
    counts: { listings: number; liveListings: number; pendingListings: number },
  ): AdminUserDetailDto {
    return {
      ...UserResponseDto.from(user),
      listings: counts.listings,
      liveListings: counts.liveListings,
      pendingListings: counts.pendingListings,
    };
  }
}
