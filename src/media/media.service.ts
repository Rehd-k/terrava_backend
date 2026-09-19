import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import ImageKit from '@imagekit/nodejs';
import type { Env } from '../config/env.validation.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateMediaDto } from './dto/create-media.dto.js';
import type { ImageKitAuthDto } from './dto/imagekit-auth.dto.js';
import { MediaResponseDto } from './dto/media-response.dto.js';

@Injectable()
export class MediaService {
  private readonly imageKit: ImageKit;

  constructor(
    private readonly configService: ConfigService<Env, true>,
    private readonly prisma: PrismaService,
  ) {
    this.imageKit = new ImageKit({
      privateKey: this.configService.get('IMAGEKIT_PRIVATE_KEY', {
        infer: true,
      }),
    });
  }

  getUploadAuthentication(): ImageKitAuthDto {
    const auth = this.imageKit.helper.getAuthenticationParameters();

    return {
      token: auth.token,
      expire: auth.expire,
      publicKey: this.configService.get('IMAGEKIT_PUBLIC_KEY', { infer: true }),
      signature: auth.signature,
    };
  }

  async create(userId: string, dto: CreateMediaDto): Promise<MediaResponseDto> {
    let propertyId = dto.propertyId ?? null;
    let listingId = dto.listingId ?? null;

    if (listingId) {
      const listing = await this.prisma.listing.findFirst({
        where: { id: listingId, userId },
        select: { id: true, propertyId: true },
      });
      if (!listing) {
        throw new ForbiddenException('You do not own this listing');
      }
      propertyId = propertyId ?? listing.propertyId;
    } else if (propertyId) {
      const property = await this.prisma.property.findFirst({
        where: { id: propertyId, createdById: userId },
        select: { id: true },
      });
      if (!property) {
        throw new ForbiddenException('You do not own this property');
      }
    }

    const media = await this.prisma.media.create({
      data: {
        imageKitFileId: dto.imageKitFileId,
        url: dto.url,
        fileType: dto.fileType,
        mediaType: dto.mediaType,
        thumbnailUrl: dto.thumbnailUrl,
        width: dto.width,
        height: dto.height,
        duration: dto.duration,
        sortOrder: dto.sortOrder ?? 0,
        propertyId,
        listingId,
      },
    });

    return MediaResponseDto.from(media);
  }

  async remove(userId: string, id: string): Promise<void> {
    const media = await this.prisma.media.findUnique({
      where: { id },
      include: {
        listing: { select: { userId: true } },
        property: { select: { createdById: true } },
      },
    });

    if (!media) {
      throw new NotFoundException('Media not found');
    }

    const ownsListing = media.listing?.userId === userId;
    const ownsProperty = media.property?.createdById === userId;
    if (!ownsListing && !ownsProperty) {
      throw new ForbiddenException('You cannot delete this media');
    }

    await this.prisma.media.delete({ where: { id } });
  }
}
