import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ConversationKind,
  MediaType,
  TransactionType,
  VerificationStatus,
  type Conversation,
  type Listing,
  type Media,
  type Message,
  type Property,
  type User,
} from '../../generated/client.js';
import { RoommateThreadContextDto } from '../../roommates/dto/roommate.dto.js';
import { MessageDto } from './message.dto.js';

export class ConversationUserDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  profileImageUrl!: string | null;

  @ApiProperty({ enum: VerificationStatus })
  verificationStatus!: VerificationStatus;

  static from(user: User): ConversationUserDto {
    return {
      id: user.id,
      name: user.name,
      profileImageUrl: user.profileImageUrl,
      verificationStatus: user.verificationStatus,
    };
  }
}

export class ConversationListingDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty({ enum: TransactionType })
  transactionType!: TransactionType;

  @ApiPropertyOptional({ type: String, nullable: true })
  city!: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  thumbnailUrl!: string | null;

  static from(
    listing: Listing & { property: Property; media: Media[] },
  ): ConversationListingDto {
    const sortedMedia = [...listing.media].sort(
      (a, b) => a.sortOrder - b.sortOrder,
    );
    const firstImage =
      sortedMedia.find((m) => m.mediaType === MediaType.IMAGE) ??
      sortedMedia[0];

    return {
      id: listing.id,
      title: listing.title,
      transactionType: listing.transactionType,
      city: listing.property.city,
      thumbnailUrl: firstImage?.thumbnailUrl ?? firstImage?.url ?? null,
    };
  }
}

export type ConversationWithRelations = Conversation & {
  listing: (Listing & { property: Property; media: Media[] }) | null;
  buyer: User;
  lister: User;
  messages: Message[];
};

export class ConversationSummaryDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ enum: ConversationKind })
  kind!: ConversationKind;

  @ApiPropertyOptional({ type: ConversationListingDto, nullable: true })
  listing!: ConversationListingDto | null;

  @ApiPropertyOptional({ type: RoommateThreadContextDto, nullable: true })
  roommate!: RoommateThreadContextDto | null;

  @ApiProperty({ type: ConversationUserDto })
  otherUser!: ConversationUserDto;

  @ApiPropertyOptional({ type: MessageDto, nullable: true })
  lastMessage!: MessageDto | null;

  @ApiProperty()
  unreadCount!: number;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  @ApiPropertyOptional({ type: Date, nullable: true })
  lastMessageAt!: Date | null;

  static from(
    conversation: ConversationWithRelations,
    viewerId: string,
    unreadCount: number,
    roommate: RoommateThreadContextDto | null = null,
  ): ConversationSummaryDto {
    const otherUser =
      conversation.buyerId === viewerId
        ? conversation.lister
        : conversation.buyer;
    const lastMessage = conversation.messages[0] ?? null;

    return {
      id: conversation.id,
      kind: conversation.kind,
      listing: conversation.listing
        ? ConversationListingDto.from(conversation.listing)
        : null,
      roommate,
      otherUser: ConversationUserDto.from(otherUser),
      lastMessage: lastMessage ? MessageDto.from(lastMessage) : null,
      unreadCount,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
      lastMessageAt: conversation.lastMessageAt,
    };
  }
}
