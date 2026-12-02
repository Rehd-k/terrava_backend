import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type {
  AccountStatus,
  User,
  UserRole,
  VerificationStatus,
} from '../../generated/client.js';
import { AccountPurpose, ListedBy } from '../../generated/client.js';

export class UserResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  email: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  phone: string | null;

  @ApiPropertyOptional({ enum: AccountPurpose, nullable: true })
  accountPurpose: AccountPurpose | null;

  @ApiPropertyOptional({ enum: ListedBy, nullable: true })
  listerRole: ListedBy | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  profileImageUrl: string | null;

  @ApiProperty()
  verificationStatus: VerificationStatus;

  @ApiProperty()
  accountStatus: AccountStatus;

  @ApiProperty()
  role: UserRole;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  static from(user: User): UserResponseDto {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      accountPurpose: user.accountPurpose,
      listerRole: user.listerRole,
      profileImageUrl: user.profileImageUrl,
      verificationStatus: user.verificationStatus,
      accountStatus: user.accountStatus,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}
