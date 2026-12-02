import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MinLength, ValidateIf } from 'class-validator';
import { AccountPurpose, ListedBy } from '../../generated/client.js';

export class UpdateUserDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  phone?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  @IsOptional()
  @IsString()
  profileImageUrl?: string | null;

  @ApiPropertyOptional({ enum: AccountPurpose })
  @IsOptional()
  @IsEnum(AccountPurpose)
  accountPurpose?: AccountPurpose;

  @ApiPropertyOptional({ enum: ListedBy })
  @ValidateIf(
    (dto: UpdateUserDto) =>
      dto.accountPurpose === AccountPurpose.LIST ||
      dto.accountPurpose === AccountPurpose.BOTH,
  )
  @IsEnum(ListedBy)
  listerRole?: ListedBy;
}
