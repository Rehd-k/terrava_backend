import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MediaType, type Media } from '../../generated/client.js';

export class MediaResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  imageKitFileId!: string;

  @ApiProperty()
  url!: string;

  @ApiProperty()
  fileType!: string;

  @ApiProperty({ enum: MediaType })
  mediaType!: MediaType;

  @ApiPropertyOptional({ type: String, nullable: true })
  thumbnailUrl!: string | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  width!: number | null;

  @ApiPropertyOptional({ type: Number, nullable: true })
  height!: number | null;

  @ApiProperty()
  sortOrder!: number;

  @ApiPropertyOptional({ type: String, nullable: true })
  propertyId!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  listingId!: string | null;

  static from(media: Media): MediaResponseDto {
    return {
      id: media.id,
      imageKitFileId: media.imageKitFileId,
      url: media.url,
      fileType: media.fileType,
      mediaType: media.mediaType,
      thumbnailUrl: media.thumbnailUrl,
      width: media.width,
      height: media.height,
      sortOrder: media.sortOrder,
      propertyId: media.propertyId,
      listingId: media.listingId,
    };
  }
}
