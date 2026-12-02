import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ListingStatus,
  type Prisma,
  type User,
} from '../generated/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { UpdateUserDto } from './dto/update-user.dto.js';
import type { UserStatsDto } from './dto/user-stats.dto.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  create(data: Prisma.UserCreateInput): Promise<User> {
    return this.prisma.user.create({ data });
  }

  findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async update(id: string, dto: UpdateUserDto): Promise<User> {
    const data: Prisma.UserUpdateInput = {};
    if (dto.name != null) {
      data.name = dto.name.trim();
    }
    if (dto.phone !== undefined) {
      const phone = dto.phone?.trim() || null;
      if (phone) {
        const taken = await this.prisma.user.findFirst({
          where: { phone, NOT: { id } },
          select: { id: true },
        });
        if (taken) {
          throw new ConflictException('Phone is already in use');
        }
      }
      data.phone = phone;
    }
    if (dto.profileImageUrl !== undefined) {
      data.profileImageUrl = dto.profileImageUrl?.trim() || null;
    }
    if (dto.accountPurpose != null) {
      data.accountPurpose = dto.accountPurpose;
    }
    if (dto.listerRole != null) {
      data.listerRole = dto.listerRole;
    }

    try {
      return await this.prisma.user.update({ where: { id }, data });
    } catch (error) {
      const code =
        typeof error === 'object' && error && 'code' in error
          ? String((error as { code?: string }).code)
          : '';
      if (code === 'P2025') {
        throw new NotFoundException('User not found');
      }
      throw error;
    }
  }

  async stats(userId: string): Promise<UserStatsDto> {
    const [listings, live, inReview, saved] = await Promise.all([
      this.prisma.listing.count({ where: { userId } }),
      this.prisma.listing.count({
        where: { userId, status: ListingStatus.APPROVED },
      }),
      this.prisma.listing.count({
        where: {
          userId,
          status: {
            in: [ListingStatus.PENDING_REVIEW, ListingStatus.CHANGES_REQUESTED],
          },
        },
      }),
      this.prisma.savedListing.count({ where: { userId } }),
    ]);

    return { listings, live, inReview, saved };
  }
}
