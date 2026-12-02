import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { normalizeSearchQuery } from './home.logic.js';

@Injectable()
export class HomeActivityService {
  constructor(private readonly prisma: PrismaService) {}

  async recordView(userId: string, listingId: string): Promise<void> {
    await this.prisma.listingView.upsert({
      where: { userId_listingId: { userId, listingId } },
      create: { userId, listingId },
      update: { viewedAt: new Date() },
    });
  }

  async recordSearch(
    query: string,
    userId?: string | null,
  ): Promise<void> {
    const normalized = normalizeSearchQuery(query);
    if (!normalized) return;

    try {
      await this.prisma.searchEvent.create({
        data: {
          query: normalized,
          userId: userId ?? null,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        await this.prisma.searchEvent.create({
          data: { query: normalized },
        });
        return;
      }
      throw error;
    }
  }
}
