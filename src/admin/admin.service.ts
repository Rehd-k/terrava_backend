import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AccountStatus,
  ListingStatus,
  VerificationStatus,
  type Prisma,
} from '../generated/client.js';
import { ListingDetailDto } from '../listings/dto/listing-detail.dto.js';
import {
  listingDetailInclude,
  listingPinInclude,
} from '../listings/listing-query.builder.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UserResponseDto } from '../users/dto/user-response.dto.js';
import type { AdminListingsQueryDto } from './dto/admin-listings-query.dto.js';
import { AdminListingSummaryDto } from './dto/admin-listing-summary.dto.js';
import type { AdminStatsDto } from './dto/admin-stats.dto.js';
import { AdminUserDetailDto } from './dto/admin-user-detail.dto.js';
import type { AdminUsersQueryDto } from './dto/admin-users-query.dto.js';
import type { PaginatedAdminListingsDto } from './dto/paginated-listings.dto.js';
import type { PaginatedUsersDto } from './dto/paginated-users.dto.js';

const REVIEWABLE_STATUSES: ListingStatus[] = [ListingStatus.PENDING_REVIEW];
const SUSPENDABLE_STATUSES: ListingStatus[] = [
  ListingStatus.APPROVED,
  ListingStatus.PENDING_REVIEW,
];

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async stats(): Promise<AdminStatsDto> {
    const [
      pendingUsers,
      verifiedUsers,
      suspendedUsers,
      pendingListings,
      liveListings,
      suspendedListings,
      reportedRoommates,
    ] = await Promise.all([
      this.prisma.user.count({
        where: { verificationStatus: VerificationStatus.PENDING },
      }),
      this.prisma.user.count({
        where: { verificationStatus: VerificationStatus.VERIFIED },
      }),
      this.prisma.user.count({
        where: { accountStatus: AccountStatus.SUSPENDED },
      }),
      this.prisma.listing.count({
        where: { status: ListingStatus.PENDING_REVIEW },
      }),
      this.prisma.listing.count({
        where: { status: ListingStatus.APPROVED },
      }),
      this.prisma.listing.count({
        where: { status: ListingStatus.SUSPENDED },
      }),
      this.prisma.roommateProfile.count({
        where: { reports: { some: { dismissedAt: null } } },
      }),
    ]);

    return {
      pendingUsers,
      verifiedUsers,
      suspendedUsers,
      pendingListings,
      liveListings,
      suspendedListings,
      reportedRoommates,
    };
  }

  async listUsers(query: AdminUsersQueryDto): Promise<PaginatedUsersDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.UserWhereInput = {};

    if (query.verificationStatus) {
      where.verificationStatus = query.verificationStatus;
    }
    if (query.accountStatus) {
      where.accountStatus = query.accountStatus;
    }

    const q = query.q?.trim();
    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
      ];
    }

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      items: users.map((user) => UserResponseDto.from(user)),
      total,
      page,
      limit,
    };
  }

  async getUser(id: string): Promise<AdminUserDetailDto> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const [listings, liveListings, pendingListings] = await Promise.all([
      this.prisma.listing.count({ where: { userId: id } }),
      this.prisma.listing.count({
        where: { userId: id, status: ListingStatus.APPROVED },
      }),
      this.prisma.listing.count({
        where: { userId: id, status: ListingStatus.PENDING_REVIEW },
      }),
    ]);

    return AdminUserDetailDto.fromUser(user, {
      listings,
      liveListings,
      pendingListings,
    });
  }

  async verifyUser(id: string): Promise<AdminUserDetailDto> {
    await this.requireUser(id);
    await this.prisma.user.update({
      where: { id },
      data: { verificationStatus: VerificationStatus.VERIFIED },
    });
    return this.getUser(id);
  }

  async rejectVerification(id: string): Promise<AdminUserDetailDto> {
    await this.requireUser(id);
    await this.prisma.user.update({
      where: { id },
      data: { verificationStatus: VerificationStatus.UNVERIFIED },
    });
    return this.getUser(id);
  }

  async suspendUser(actorId: string, id: string): Promise<AdminUserDetailDto> {
    if (actorId === id) {
      throw new BadRequestException('You cannot suspend your own account');
    }
    await this.requireUser(id);
    await this.prisma.user.update({
      where: { id },
      data: { accountStatus: AccountStatus.SUSPENDED },
    });
    return this.getUser(id);
  }

  async activateUser(id: string): Promise<AdminUserDetailDto> {
    await this.requireUser(id);
    await this.prisma.user.update({
      where: { id },
      data: { accountStatus: AccountStatus.ACTIVE },
    });
    return this.getUser(id);
  }

  async listListings(
    query: AdminListingsQueryDto,
  ): Promise<PaginatedAdminListingsDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where: Prisma.ListingWhereInput = {};
    if (!query.all) {
      where.status = query.status ?? ListingStatus.PENDING_REVIEW;
    }

    const q = query.q?.trim();
    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { property: { is: { city: { contains: q, mode: 'insensitive' } } } },
        {
          property: { is: { address: { contains: q, mode: 'insensitive' } } },
        },
        { user: { is: { name: { contains: q, mode: 'insensitive' } } } },
        { user: { is: { email: { contains: q, mode: 'insensitive' } } } },
      ];
    }

    const [listings, total] = await Promise.all([
      this.prisma.listing.findMany({
        where,
        include: {
          ...listingPinInclude,
          user: true,
        },
        orderBy: [{ submittedAt: 'desc' }, { updatedAt: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.listing.count({ where }),
    ]);

    return {
      items: listings.map((listing) => AdminListingSummaryDto.from(listing)),
      total,
      page,
      limit,
    };
  }

  async getListing(id: string): Promise<ListingDetailDto> {
    const listing = await this.prisma.listing.findUnique({
      where: { id },
      include: listingDetailInclude,
    });
    if (!listing) {
      throw new NotFoundException('Listing not found');
    }
    return ListingDetailDto.from(listing);
  }

  async approveListing(id: string): Promise<ListingDetailDto> {
    await this.requireListingStatus(id, REVIEWABLE_STATUSES, 'approve');
    await this.prisma.listing.update({
      where: { id },
      data: {
        status: ListingStatus.APPROVED,
        approvedAt: new Date(),
        rejectedAt: null,
        reviewNote: null,
      },
    });
    return this.getListing(id);
  }

  async rejectListing(id: string, note: string): Promise<ListingDetailDto> {
    await this.requireListingStatus(id, REVIEWABLE_STATUSES, 'reject');
    await this.prisma.listing.update({
      where: { id },
      data: {
        status: ListingStatus.REJECTED,
        rejectedAt: new Date(),
        reviewNote: note.trim(),
      },
    });
    return this.getListing(id);
  }

  async requestChanges(id: string, note: string): Promise<ListingDetailDto> {
    await this.requireListingStatus(
      id,
      REVIEWABLE_STATUSES,
      'request changes on',
    );
    await this.prisma.listing.update({
      where: { id },
      data: {
        status: ListingStatus.CHANGES_REQUESTED,
        reviewNote: note.trim(),
      },
    });
    return this.getListing(id);
  }

  async suspendListing(id: string): Promise<ListingDetailDto> {
    await this.requireListingStatus(id, SUSPENDABLE_STATUSES, 'suspend');
    await this.prisma.listing.update({
      where: { id },
      data: {
        status: ListingStatus.SUSPENDED,
      },
    });
    return this.getListing(id);
  }

  private async requireUser(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
  }

  private async requireListingStatus(
    id: string,
    allowed: ListingStatus[],
    action: string,
  ) {
    const listing = await this.prisma.listing.findUnique({
      where: { id },
      select: { id: true, status: true },
    });
    if (!listing) {
      throw new NotFoundException('Listing not found');
    }
    if (!allowed.includes(listing.status)) {
      throw new BadRequestException(
        `Cannot ${action} a listing with status ${listing.status}`,
      );
    }
  }
}
