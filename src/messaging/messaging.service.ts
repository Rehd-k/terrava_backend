import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ListingStatus,
  ConversationKind,
  type Prisma,
} from '../generated/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RoommatesService } from '../roommates/roommates.service.js';
import { RoommateThreadContextDto } from '../roommates/dto/roommate.dto.js';
import type { CreateConversationDto, StartRoommateConversationDto } from './dto/create-conversation.dto.js';
import {
  ConversationSummaryDto,
  type ConversationWithRelations,
} from './dto/conversation-summary.dto.js';
import type { ListMessagesQueryDto } from './dto/list-messages-query.dto.js';
import { MessageDto } from './dto/message.dto.js';
import type { MessagePageDto } from './dto/message-page.dto.js';
import { MessagingGateway } from './messaging.gateway.js';

const listingSnippetInclude = {
  property: true,
  media: {
    orderBy: { sortOrder: 'asc' as const },
  },
} satisfies Prisma.ListingInclude;

const conversationInclude = {
  listing: { include: listingSnippetInclude },
  buyer: true,
  lister: true,
  messages: {
    orderBy: { createdAt: 'desc' as const },
    take: 1,
  },
} satisfies Prisma.ConversationInclude;

@Injectable()
export class MessagingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: MessagingGateway,
    private readonly roommates: RoommatesService,
  ) {}

  async listConversations(userId: string): Promise<ConversationSummaryDto[]> {
    const conversations = await this.prisma.conversation.findMany({
      where: {
        OR: [{ buyerId: userId }, { listerId: userId }],
      },
      include: conversationInclude,
      orderBy: [
        { lastMessageAt: { sort: 'desc', nulls: 'last' } },
        { updatedAt: 'desc' },
      ],
    });

    const unreadById = await this.unreadCountsFor(
      conversations.map((conversation) => ({
        id: conversation.id,
        lastReadAt: this.lastReadAt(conversation, userId),
      })),
      userId,
    );

    const contexts = await this.roommates.threadContexts(
      userId,
      conversations
        .filter((conversation) => conversation.kind === ConversationKind.ROOMMATE)
        .map((conversation) => this.otherUserId(conversation, userId)),
    );

    return conversations.map((conversation) =>
      ConversationSummaryDto.from(
        conversation,
        userId,
        unreadById.get(conversation.id) ?? 0,
        this.roommateContext(conversation, userId, contexts),
      ),
    );
  }

  async unreadTotal(userId: string): Promise<number> {
    const conversations = await this.prisma.conversation.findMany({
      where: {
        OR: [{ buyerId: userId }, { listerId: userId }],
      },
      select: {
        id: true,
        buyerId: true,
        listerId: true,
        buyerLastReadAt: true,
        listerLastReadAt: true,
      },
    });

    const unreadById = await this.unreadCountsFor(
      conversations.map((conversation) => ({
        id: conversation.id,
        lastReadAt: this.lastReadAt(conversation, userId),
      })),
      userId,
    );

    return [...unreadById.values()].reduce((sum, count) => sum + count, 0);
  }

  async getConversation(
    userId: string,
    conversationId: string,
  ): Promise<ConversationSummaryDto> {
    const conversation = await this.requireParticipant(
      userId,
      conversationId,
    );
    return this.toSummary(conversation, userId);
  }

  async startConversation(
    userId: string,
    dto: CreateConversationDto,
  ): Promise<ConversationSummaryDto> {
    const listing = await this.prisma.listing.findFirst({
      where: { id: dto.listingId, status: ListingStatus.APPROVED },
      select: { id: true, userId: true },
    });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }
    if (listing.userId === userId) {
      throw new BadRequestException('You cannot message your own listing');
    }

    const existing = await this.prisma.conversation.findUnique({
      where: {
        listingId_buyerId: {
          listingId: listing.id,
          buyerId: userId,
        },
      },
      include: conversationInclude,
    });

    const conversation =
      existing ??
      (await this.prisma.conversation.create({
        data: {
          listingId: listing.id,
          buyerId: userId,
          listerId: listing.userId,
        },
        include: conversationInclude,
      }));

    if (dto.message?.trim()) {
      await this.sendMessage(userId, conversation.id, dto.message.trim());
      return this.getConversation(userId, conversation.id);
    }

    return this.toSummary(conversation, userId);
  }

  async startRoommateConversation(
    userId: string,
    dto: StartRoommateConversationDto,
  ): Promise<ConversationSummaryDto> {
    const pairKey = [userId, dto.userId].sort().join(':');
    const [buyerId, listerId] = pairKey.split(':') as [string, string];

    const existing = await this.prisma.conversation.findUnique({
      where: { pairKey },
      include: conversationInclude,
    });
    if (existing) {
      return this.toSummary(existing, userId);
    }

    await this.roommates.assertCanMessage(userId, dto.userId);

    const conversation = await this.prisma.conversation.create({
      data: {
        kind: ConversationKind.ROOMMATE,
        pairKey,
        buyerId,
        listerId,
      },
      include: conversationInclude,
    });

    return this.toSummary(conversation, userId);
  }

  async listMessages(
    userId: string,
    conversationId: string,
    query: ListMessagesQueryDto,
  ): Promise<MessagePageDto> {
    await this.requireParticipant(userId, conversationId);

    const limit = Math.min(query.limit ?? 50, 100);
    const where: Prisma.MessageWhereInput = { conversationId };

    if (query.before) {
      const cursor = await this.prisma.message.findFirst({
        where: { id: query.before, conversationId },
        select: { createdAt: true },
      });
      if (!cursor) {
        throw new NotFoundException('Message not found');
      }
      where.createdAt = { lt: cursor.createdAt };
    }

    const rows = await this.prisma.message.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
    });

    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, limit) : rows;

    return {
      items: page.reverse().map((message) => MessageDto.from(message)),
      hasMore,
    };
  }

  async sendMessage(
    userId: string,
    conversationId: string,
    body: string,
  ): Promise<MessageDto> {
    const trimmed = body.trim();
    if (!trimmed) {
      throw new BadRequestException('Message cannot be empty');
    }

    const conversation = await this.requireParticipant(
      userId,
      conversationId,
    );

    const now = new Date();
    const isBuyer = conversation.buyerId === userId;

    await this.prisma.$transaction([
      this.prisma.message.create({
        data: {
          conversationId,
          senderId: userId,
          body: trimmed,
        },
      }),
      this.prisma.conversation.update({
        where: { id: conversationId },
        data: {
          lastMessageAt: now,
          ...(isBuyer
            ? { buyerLastReadAt: now }
            : { listerLastReadAt: now }),
        },
      }),
    ]);

    const updated = await this.requireParticipant(userId, conversationId);
    const summary = await this.toSummary(updated, userId);
    const counterpartId =
      isBuyer ? conversation.listerId : conversation.buyerId;
    const counterpartSummary = await this.toSummary(updated, counterpartId);

    const lastMessage = summary.lastMessage;
    if (!lastMessage) {
      throw new BadRequestException('Failed to send message');
    }

    this.gateway.emitNewMessage(
      [conversation.buyerId, conversation.listerId],
      lastMessage,
    );
    this.gateway.emitConversationUpdated([
      { userId, summary },
      { userId: counterpartId, summary: counterpartSummary },
    ]);

    return lastMessage;
  }

  async markRead(
    userId: string,
    conversationId: string,
  ): Promise<ConversationSummaryDto> {
    const conversation = await this.requireParticipant(
      userId,
      conversationId,
    );
    const isBuyer = conversation.buyerId === userId;
    const now = new Date();

    const updated = await this.prisma.conversation.update({
      where: { id: conversationId },
      data: isBuyer ? { buyerLastReadAt: now } : { listerLastReadAt: now },
      include: conversationInclude,
    });

    const summary = await this.toSummary(updated, userId);
    this.gateway.emitConversationUpdated([{ userId, summary }]);
    return summary;
  }

  private async requireParticipant(
    userId: string,
    conversationId: string,
  ): Promise<ConversationWithRelations> {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      include: conversationInclude,
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }
    if (conversation.buyerId !== userId && conversation.listerId !== userId) {
      throw new ForbiddenException('You are not part of this conversation');
    }

    return conversation;
  }

  private lastReadAt(
    conversation: {
      buyerId: string;
      listerId: string;
      buyerLastReadAt: Date | null;
      listerLastReadAt: Date | null;
    },
    userId: string,
  ): Date | null {
    return conversation.buyerId === userId
      ? conversation.buyerLastReadAt
      : conversation.listerLastReadAt;
  }

  private async unreadCountsFor(
    conversations: Array<{ id: string; lastReadAt: Date | null }>,
    userId: string,
  ): Promise<Map<string, number>> {
    const counts = new Map<string, number>();
    if (conversations.length === 0) {
      return counts;
    }

    await Promise.all(
      conversations.map(async (conversation) => {
        const count = await this.prisma.message.count({
          where: {
            conversationId: conversation.id,
            senderId: { not: userId },
            ...(conversation.lastReadAt
              ? { createdAt: { gt: conversation.lastReadAt } }
              : {}),
          },
        });
        counts.set(conversation.id, count);
      }),
    );

    return counts;
  }

  private async toSummary(
    conversation: ConversationWithRelations,
    viewerId: string,
  ): Promise<ConversationSummaryDto> {
    const unreadById = await this.unreadCountsFor(
      [
        {
          id: conversation.id,
          lastReadAt: this.lastReadAt(conversation, viewerId),
        },
      ],
      viewerId,
    );

    return ConversationSummaryDto.from(
      conversation,
      viewerId,
      unreadById.get(conversation.id) ?? 0,
      await this.roommateContextFor(conversation, viewerId),
    );
  }

  private otherUserId(
    conversation: { buyerId: string; listerId: string },
    viewerId: string,
  ): string {
    return conversation.buyerId === viewerId
      ? conversation.listerId
      : conversation.buyerId;
  }

  private roommateContext(
    conversation: ConversationWithRelations,
    viewerId: string,
    contexts: Map<string, RoommateThreadContextDto>,
  ): RoommateThreadContextDto | null {
    if (conversation.kind !== ConversationKind.ROOMMATE) {
      return null;
    }
    return (
      contexts.get(this.otherUserId(conversation, viewerId)) ??
      RoommateThreadContextDto.unavailable()
    );
  }

  private async roommateContextFor(
    conversation: ConversationWithRelations,
    viewerId: string,
  ): Promise<RoommateThreadContextDto | null> {
    if (conversation.kind !== ConversationKind.ROOMMATE) {
      return null;
    }
    const contexts = await this.roommates.threadContexts(viewerId, [
      this.otherUserId(conversation, viewerId),
    ]);
    return this.roommateContext(conversation, viewerId, contexts);
  }
}
