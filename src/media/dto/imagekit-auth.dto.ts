import { ApiProperty } from '@nestjs/swagger';

export class ImageKitAuthDto {
  @ApiProperty()
  token: string;

  @ApiProperty()
  expire: number;

  @ApiProperty()
  signature: string;

  @ApiProperty()
  publicKey: string;
}
