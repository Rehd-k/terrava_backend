import { describe, expect, it } from 'vitest';
import { ConversationSummaryDto } from './dto/conversation-summary.dto.js';
import { MessageDto } from './dto/message.dto.js';
import {
  ListingStatus,
  ListingType,
  MediaType,
  PropertyType,
  TransactionType,
  VerificationStatus,
  AccountStatus,
  UserRole,
  ConversationKind,
  type Conversation,
  type Listing,
  type Media,
  type Message,
  type Property,
  type User,
} from '../generated/client.js';

function user(partial: Partial<User> & Pick<User, 'id' | 'name'>): User {
  return {
    email: `${partial.id}@terrava.local`,
    phone: null,
    accountPurpose: null,
    listerRole: null,
    passwordHash: null,
    profileImageUrl: null,
    verificationStatus: VerificationStatus.VERIFIED,
    accountStatus: AccountStatus.ACTIVE,
    role: UserRole.USER,
    featuredOnHome: false,
    homeSortOrder: 0,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    ...partial,
  };
}

describe('ConversationSummaryDto', () => {
  it('shows the counterpart and last message from the viewer perspective', () => {
    const now = new Date('2026-09-08T12:00:00.000Z');
    const buyer = user({ id: 'buyer-1', name: 'Jordan Hale' });
    const lister = user({ id: 'lister-1', name: 'Elena Vance' });
    const listing = {
      id: 'listing-1',
      propertyId: 'property-1',
      userId: lister.id,
      listingType: ListingType.STANDARD,
      transactionType: TransactionType.SALE,
      price: 100 as unknown as Listing['price'],
      currency: 'USD',
      status: ListingStatus.APPROVED,
      listedBy: 'OWNER',
      pricePeriod: 'ONE_OFF',
      agencyFee: null,
      legalFee: null,
      title: 'The Glass Pavilion Villa',
      description: null,
      submittedAt: now,
      approvedAt: now,
      rejectedAt: null,
      reviewNote: null,
      createdAt: now,
      updatedAt: now,
      property: {
        id: 'property-1',
        createdById: lister.id,
        type: PropertyType.HOUSE,
        address: '1 Crest Ridge Road',
        unitLabel: null,
        city: 'Bel Air',
        state: 'CA',
        country: 'US',
        latitude: 0 as unknown as Property['latitude'],
        longitude: 0 as unknown as Property['longitude'],
        propertySize: null,
        landSize: null,
        bedrooms: 4,
        bathrooms: null,
        description: null,
        amenities: [],
        createdAt: now,
        updatedAt: now,
      } satisfies Property,
      media: [
        {
          id: 'media-1',
          imageKitFileId: 'seed-glass',
          url: 'https://example.com/villa.jpg',
          fileType: 'image/jpeg',
          mediaType: MediaType.IMAGE,
          thumbnailUrl: 'https://example.com/villa-thumb.jpg',
          width: null,
          height: null,
          duration: null,
          sortOrder: 0,
          propertyId: 'property-1',
          listingId: 'listing-1',
          createdAt: now,
        } satisfies Media,
      ],
    } satisfies Listing & { property: Property; media: Media[] };

    const lastMessage = {
      id: 'msg-1',
      conversationId: 'convo-1',
      senderId: buyer.id,
      body: 'Is the pavilion still available for a private showing?',
      createdAt: now,
      updatedAt: now,
    } satisfies Message;

    const conversation = {
      id: 'convo-1',
      kind: ConversationKind.LISTING,
      listingId: listing.id,
      pairKey: null,
      buyerId: buyer.id,
      listerId: lister.id,
      lastMessageAt: now,
      buyerLastReadAt: now,
      listerLastReadAt: null,
      createdAt: now,
      updatedAt: now,
      listing,
      buyer,
      lister,
      messages: [lastMessage],
    } satisfies Conversation & {
      listing: Listing & { property: Property; media: Media[] };
      buyer: User;
      lister: User;
      messages: Message[];
    };

    const asLister = ConversationSummaryDto.from(conversation, lister.id, 1);
    expect(asLister.otherUser.name).toBe('Jordan Hale');
    expect(asLister.unreadCount).toBe(1);
    expect(asLister.listing?.city).toBe('Bel Air');
    expect(asLister.roommate).toBeNull();
    expect(asLister.lastMessage).toEqual(MessageDto.from(lastMessage));

    const asBuyer = ConversationSummaryDto.from(conversation, buyer.id, 0);
    expect(asBuyer.otherUser.name).toBe('Elena Vance');
    expect(asBuyer.unreadCount).toBe(0);
  });
});
