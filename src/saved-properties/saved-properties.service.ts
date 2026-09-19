import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ListingStatus } from '../generated/client.js';
import { listingPinInclude } from '../listings/listing-query.builder.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { SavedListingDto } from './dto/saved-listing.dto.js';

@Injectable()
export class SavedPropertiesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string): Promise<SavedListingDto[]> {
    const rows = await this.prisma.savedListing.findMany({
      where: { userId },
      include: {
        listing: { include: listingPinInclude },
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row) => SavedListingDto.from(row.listing, row.createdAt));
  }

  async isSaved(userId: string, listingId: string): Promise<boolean> {
    const row = await this.prisma.savedListing.findUnique({
      where: { userId_listingId: { userId, listingId } },
      select: { id: true },
    });
    return row != null;
  }

  async save(userId: string, listingId: string): Promise<SavedListingDto> {
    const listing = await this.prisma.listing.findFirst({
      where: { id: listingId, status: ListingStatus.APPROVED },
      include: listingPinInclude,
    });
    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    try {
      const row = await this.prisma.savedListing.create({
        data: { userId, listingId },
      });
      return SavedListingDto.from(listing, row.createdAt);
    } catch (error) {
      const code =
        typeof error === 'object' && error && 'code' in error
          ? String((error as { code?: string }).code)
          : '';
      if (code === 'P2002') {
        throw new ConflictException('Listing is already saved');
      }
      throw error;
    }
  }

  async unsave(userId: string, listingId: string): Promise<void> {
    try {
      await this.prisma.savedListing.delete({
        where: { userId_listingId: { userId, listingId } },
      });
    } catch (error) {
      const code =
        typeof error === 'object' && error && 'code' in error
          ? String((error as { code?: string }).code)
          : '';
      if (code === 'P2025') {
        throw new NotFoundException('Saved listing not found');
      }
      throw error;
    }
  }
}
