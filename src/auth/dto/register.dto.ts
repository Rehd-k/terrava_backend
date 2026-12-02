import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { AccountPurpose, ListedBy } from '../../generated/client.js';

export class RegisterDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  name: string;

  @ApiProperty()
  @IsEmail()
  email: string;

  @ApiProperty({ minLength: 10 })
  @IsString()
  @MinLength(10)
  phone: string;

  @ApiProperty({ enum: AccountPurpose })
  @IsEnum(AccountPurpose)
  accountPurpose: AccountPurpose;

  @ApiPropertyOptional({ enum: ListedBy })
  @ValidateIf(
    (dto: RegisterDto) =>
      dto.accountPurpose === AccountPurpose.LIST ||
      dto.accountPurpose === AccountPurpose.BOTH,
  )
  @IsEnum(ListedBy)
  listerRole?: ListedBy;

  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(8)
  password: string;
}
