import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcrypt';
import {
  AccountPurpose,
  ConversationKind,
  ListedBy,
  ListingStatus,
  MediaType,
  PricePeriod,
  PrismaClient,
  PromoAction,
  PropertyType,
  RoommateProfileStatus,
  RoommateRole,
  TransactionType,
  UserRole,
  VerificationStatus,
} from '../src/generated/client.js';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});
const prisma = new PrismaClient({ adapter });

const PLOT_SQM = 465;

type SeedUserKey = 'owner' | 'agent' | 'tenant' | 'buyer';

type SeedListing = {
  key: string;
  lister: Exclude<SeedUserKey, 'buyer'>;
  type: PropertyType;
  transactionType: TransactionType;
  listedBy: ListedBy;
  title: string;
  description: string;
  address: string;
  neighborhood: string;
  latitude: number;
  longitude: number;
  bedrooms: number | null;
  bathrooms: number | null;
  propertySize: number | null;
  landSize: number | null;
  price: number;
  agencyFee: number | null;
  legalFee: number | null;
  amenities: string[];
  images: string[];
};

const images = {
  duplex:
    'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1600&q=80',
  duplexInterior:
    'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1600&q=80',
  villa:
    'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1600&q=80',
  villaPool:
    'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1600&q=80',
  bungalow:
    'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1600&q=80',
  bungalowYard:
    'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1600&q=80',
  apartment:
    'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1600&q=80',
  apartmentLiving:
    'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1600&q=80',
  room: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1600&q=80',
  roomBath:
    'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?auto=format&fit=crop&w=1600&q=80',
  land: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1600&q=80',
  landFence:
    'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=1600&q=80',
  shop: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1600&q=80',
  shopFront:
    'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1600&q=80',
};

const listings: SeedListing[] = [
  {
    key: 'glass-pavilion',
    lister: 'owner',
    type: PropertyType.HOUSE,
    transactionType: TransactionType.SALE,
    listedBy: ListedBy.OWNER,
    title: 'Ewet Housing 4-Bed Duplex',
    description:
      'Owner-occupied duplex on a quiet street in Ewet Housing Estate. POP ceilings, fitted kitchen, BQ, and a paved compound with space for two cars.',
    address: '14 Ewet Housing Estate',
    neighborhood: 'Ewet Housing',
    latitude: 5.0165,
    longitude: 7.908,
    bedrooms: 4,
    bathrooms: 5,
    propertySize: 280,
    landSize: PLOT_SQM,
    price: 85_000_000,
    agencyFee: null,
    legalFee: 1_500_000,
    amenities: ['BQ', 'POP Ceiling', 'Paved Compound', 'Generator House'],
    images: [images.duplex, images.duplexInterior],
  },
  {
    key: 'horizon-residence',
    lister: 'agent',
    type: PropertyType.HOUSE,
    transactionType: TransactionType.SALE,
    listedBy: ListedBy.AGENT,
    title: 'Shelter Afrique 5-Bed Residence',
    description:
      'Corner-piece family home in Shelter Afrique with a large living hall, study, and ensuite bedrooms. Gated street with estate security.',
    address: '7 Atiku Abubakar Avenue',
    neighborhood: 'Shelter Afrique',
    latitude: 5.012,
    longitude: 7.921,
    bedrooms: 5,
    bathrooms: 6,
    propertySize: 360,
    landSize: PLOT_SQM * 1.5,
    price: 120_000_000,
    agencyFee: 3_000_000,
    legalFee: 2_000_000,
    amenities: ['Gated Estate', 'Study', 'Ensuite Rooms', 'Security'],
    images: [images.villa, images.villaPool],
  },
  {
    key: 'cedar-slate',
    lister: 'owner',
    type: PropertyType.HOUSE,
    transactionType: TransactionType.SALE,
    listedBy: ListedBy.OWNER,
    title: 'Osongama 3-Bed Bungalow',
    description:
      'Detached bungalow with a wide veranda and fruit trees. Direct from the owner; documents are ready for due diligence.',
    address: '22 Osongama Estate',
    neighborhood: 'Osongama',
    latitude: 5.0008,
    longitude: 7.8955,
    bedrooms: 3,
    bathrooms: 3,
    propertySize: 165,
    landSize: PLOT_SQM,
    price: 45_000_000,
    agencyFee: null,
    legalFee: 800_000,
    amenities: ['Veranda', 'Fruit Trees', 'Borehole', 'Deed of Assignment'],
    images: [images.bungalow, images.bungalowYard],
  },
  {
    key: 'aka-road-flat',
    lister: 'agent',
    type: PropertyType.APARTMENT,
    transactionType: TransactionType.SALE,
    listedBy: ListedBy.AGENT,
    title: 'Aka Road 2-Bed Apartment',
    description:
      'Upstairs two-bedroom apartment facing Aka Road. Tiled throughout, prepaid meter, and dedicated parking for one car.',
    address: '48 Aka Road',
    neighborhood: 'Aka Offot',
    latitude: 5.021,
    longitude: 7.886,
    bedrooms: 2,
    bathrooms: 2,
    propertySize: 95,
    landSize: null,
    price: 28_000_000,
    agencyFee: 840_000,
    legalFee: 500_000,
    amenities: ['Prepaid Meter', 'Tiled', 'Parking', 'Water Heater'],
    images: [images.apartment, images.apartmentLiving],
  },
  {
    key: 'topanga-plateau',
    lister: 'owner',
    type: PropertyType.LAND,
    transactionType: TransactionType.SALE,
    listedBy: ListedBy.OWNER,
    title: 'Itam 2-Plot Dry Land',
    description:
      'Two adjoining residential plots on dry land in Itam. Surveyed, fenced on two sides, with a C of O in process and a registered survey plan.',
    address: 'Itam Layout, Plot 18–19',
    neighborhood: 'Itam',
    latitude: 5.058,
    longitude: 7.903,
    bedrooms: null,
    bathrooms: null,
    propertySize: null,
    landSize: PLOT_SQM * 2,
    price: 12_500_000,
    agencyFee: null,
    legalFee: 450_000,
    amenities: ['C of O Processing', 'Surveyed', 'Fenced', 'Dry Land'],
    images: [images.land, images.landFence],
  },
  {
    key: 'ridge-site',
    lister: 'agent',
    type: PropertyType.LAND,
    transactionType: TransactionType.SALE,
    listedBy: ListedBy.AGENT,
    title: 'Abak Road 4-Plot Frontage',
    description:
      'Four plots with road frontage off Abak Road. Suitable for a mini estate or warehouse. Beaconed and covered by a deed of assignment.',
    address: 'Km 4 Abak Road',
    neighborhood: 'Abak Road',
    latitude: 5.0255,
    longitude: 7.872,
    bedrooms: null,
    bathrooms: null,
    propertySize: null,
    landSize: PLOT_SQM * 4,
    price: 32_000_000,
    agencyFee: 1_600_000,
    legalFee: 900_000,
    amenities: ['Deed of Assignment', 'Surveyed', 'Road Frontage', 'Beaconed'],
    images: [images.landFence, images.land],
  },
  {
    key: 'use-offot-plot',
    lister: 'owner',
    type: PropertyType.LAND,
    transactionType: TransactionType.SALE,
    listedBy: ListedBy.OWNER,
    title: 'Use Offot Single Plot',
    description:
      'One standard 50x100 plot in a developing layout. Owner selling directly. Accessible laterite road, close to the new residential cluster.',
    address: 'Use Offot Layout, Plot 6',
    neighborhood: 'Use Offot',
    latitude: 5.008,
    longitude: 7.938,
    bedrooms: null,
    bathrooms: null,
    propertySize: null,
    landSize: PLOT_SQM,
    price: 6_500_000,
    agencyFee: null,
    legalFee: 250_000,
    amenities: ['Deed of Assignment', '50x100', 'Laterite Access'],
    images: [images.land],
  },
  {
    key: 'aka-offot-plots',
    lister: 'agent',
    type: PropertyType.LAND,
    transactionType: TransactionType.SALE,
    listedBy: ListedBy.AGENT,
    title: 'Aka Offot 3-Plot Cluster',
    description:
      'Three contiguous plots behind Aka Offot, already sand-filled on one side. Good for a private compound.',
    address: 'Aka Offot Extension',
    neighborhood: 'Aka Offot',
    latitude: 5.0185,
    longitude: 7.879,
    bedrooms: null,
    bathrooms: null,
    propertySize: null,
    landSize: PLOT_SQM * 3,
    price: 18_000_000,
    agencyFee: 900_000,
    legalFee: 600_000,
    amenities: ['Sand-filled', 'Surveyed', 'Contiguous Plots'],
    images: [images.land, images.landFence],
  },
  {
    key: 'wellington-rent',
    lister: 'agent',
    type: PropertyType.APARTMENT,
    transactionType: TransactionType.RENT,
    listedBy: ListedBy.AGENT,
    title: 'Wellington Bassey 3-Bed Flat',
    description:
      'Newly painted 3-bedroom apartment on Wellington Bassey Way. Annual rent, with agency and legal at 10% each. Close to shops and the ring road.',
    address: '31 Wellington Bassey Way',
    neighborhood: 'Wellington Bassey',
    latitude: 5.0365,
    longitude: 7.9245,
    bedrooms: 3,
    bathrooms: 3,
    propertySize: 120,
    landSize: null,
    price: 2_400_000,
    agencyFee: 240_000,
    legalFee: 240_000,
    amenities: ['Newly Painted', 'Water Running', 'Tiled', 'Wardrobes'],
    images: [images.apartment, images.apartmentLiving],
  },
  {
    key: 'ewet-rent',
    lister: 'owner',
    type: PropertyType.APARTMENT,
    transactionType: TransactionType.RENT,
    listedBy: ListedBy.OWNER,
    title: 'Ewet 2-Bed Owner Let',
    description:
      'Self-contained two-bedroom behind the estate clinic. Landlord lives on site, no agency fee. Borehole and inverter backup.',
    address: '9 Ewet Housing Extension',
    neighborhood: 'Ewet Housing',
    latitude: 5.0192,
    longitude: 7.9114,
    bedrooms: 2,
    bathrooms: 2,
    propertySize: 78,
    landSize: null,
    price: 1_800_000,
    agencyFee: null,
    legalFee: 150_000,
    amenities: ['Owner On Site', 'Inverter', 'Borehole', 'Furnished Kitchen'],
    images: [images.apartmentLiving, images.apartment],
  },
  {
    key: 'itam-room',
    lister: 'tenant',
    type: PropertyType.ROOM,
    transactionType: TransactionType.RENT,
    listedBy: ListedBy.TENANT,
    title: 'Itam Ensuite Room (Tenant Transfer)',
    description:
      'Current tenant relocating and transferring an ensuite room in a quiet compound. Annual rent already due next quarter. Shared kitchen and courtyard.',
    address: 'Itam Housing, Block C',
    neighborhood: 'Itam',
    latitude: 5.0548,
    longitude: 7.9062,
    bedrooms: 1,
    bathrooms: 1,
    propertySize: 18,
    landSize: null,
    price: 450_000,
    agencyFee: 45_000,
    legalFee: 45_000,
    amenities: ['Ensuite', 'Shared Kitchen', 'Gated Compound', 'Prepaid Meter'],
    images: [images.room, images.roomBath],
  },
  {
    key: 'abak-shop',
    lister: 'agent',
    type: PropertyType.COMMERCIAL,
    transactionType: TransactionType.LEASE,
    listedBy: ListedBy.AGENT,
    title: 'Abak Road Lock-up Shop',
    description:
      'Ground-floor lock-up shop on a busy stretch of Abak Road. Three-year lease preferred. Suitable for retail, pharmacy, or POS hub.',
    address: '112 Abak Road',
    neighborhood: 'Abak Road',
    latitude: 5.0288,
    longitude: 7.8804,
    bedrooms: null,
    bathrooms: 1,
    propertySize: 42,
    landSize: null,
    price: 3_600_000,
    agencyFee: 360_000,
    legalFee: 360_000,
    amenities: ['Road Frontage', 'Roller Shutter', '3-Year Lease', 'Parking Bay'],
    images: [images.shopFront, images.shop],
  },
];

async function upsertUser(input: {
  email: string;
  name: string;
  passwordHash: string;
  profileImageUrl: string;
  role?: UserRole;
  verificationStatus?: VerificationStatus;
}) {
  const verificationStatus =
    input.verificationStatus ?? VerificationStatus.VERIFIED;
  const role = input.role ?? UserRole.USER;
  return prisma.user.upsert({
    where: { email: input.email },
    update: {
      name: input.name,
      verificationStatus,
      role,
      profileImageUrl: input.profileImageUrl,
      passwordHash: input.passwordHash,
    },
    create: {
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      verificationStatus,
      role,
      profileImageUrl: input.profileImageUrl,
    },
  });
}

async function main() {
  const passwordHash = await bcrypt.hash('Password123!', 12);

  const users = {
    owner: await upsertUser({
      email: 'owner@terrava.local',
      name: 'Chinedu Okon',
      passwordHash,
      profileImageUrl: 'https://ik.imagekit.io/demo/img/image_5.jpg',
    }),
    agent: await upsertUser({
      email: 'seed@terrava.local',
      name: 'Amaka Bassey',
      passwordHash,
      profileImageUrl: 'https://ik.imagekit.io/demo/img/image_4.jpg',
    }),
    tenant: await upsertUser({
      email: 'tenant@terrava.local',
      name: 'Imaobong Effiong',
      passwordHash,
      profileImageUrl: 'https://ik.imagekit.io/demo/img/image_6.jpg',
    }),
    buyer: await upsertUser({
      email: 'buyer@terrava.local',
      name: 'Ubong Akpan',
      passwordHash,
      profileImageUrl: 'https://ik.imagekit.io/demo/img/image_3.jpg',
    }),
  };

  const admin = await upsertUser({
    email: 'admin@terrava.local',
    name: 'Terrava Admin',
    passwordHash,
    profileImageUrl: 'https://ik.imagekit.io/demo/img/image_1.jpg',
    role: UserRole.ADMIN,
    verificationStatus: VerificationStatus.VERIFIED,
  });

  const pendingUser = await upsertUser({
    email: 'pending@terrava.local',
    name: 'Eno Udo',
    passwordHash,
    profileImageUrl: 'https://ik.imagekit.io/demo/img/image_2.jpg',
    verificationStatus: VerificationStatus.PENDING,
  });

  for (const sample of listings) {
    const lister = users[sample.lister];
    const pricePeriod =
      sample.transactionType === TransactionType.SALE
        ? PricePeriod.ONE_OFF
        : PricePeriod.PER_YEAR;

    const existingMedia = await prisma.media.findUnique({
      where: { imageKitFileId: `seed-${sample.key}` },
    });

    let propertyId = existingMedia?.propertyId ?? null;
    let listingId = existingMedia?.listingId ?? null;

    const propertyData = {
      type: sample.type,
      address: sample.address,
      city: sample.neighborhood,
      state: 'Akwa Ibom',
      country: 'NG',
      latitude: sample.latitude,
      longitude: sample.longitude,
      bedrooms: sample.bedrooms,
      bathrooms: sample.bathrooms,
      propertySize: sample.propertySize,
      landSize: sample.landSize,
      description: sample.description,
      amenities: [...sample.amenities],
    };

    if (!propertyId) {
      const property = await prisma.property.create({
        data: {
          createdById: lister.id,
          ...propertyData,
        },
      });
      propertyId = property.id;
    } else {
      await prisma.property.update({
        where: { id: propertyId },
        data: propertyData,
      });
    }

    const listingData = {
      userId: lister.id,
      transactionType: sample.transactionType,
      listedBy: sample.listedBy,
      pricePeriod,
      price: sample.price,
      agencyFee: sample.agencyFee,
      legalFee: sample.legalFee,
      currency: 'NGN',
      status: ListingStatus.APPROVED,
      title: sample.title,
      description: sample.description,
      submittedAt: new Date(),
      approvedAt: new Date(),
    };

    if (!listingId) {
      const listing = await prisma.listing.create({
        data: {
          propertyId,
          ...listingData,
        },
      });
      listingId = listing.id;
    } else {
      await prisma.listing.update({
        where: { id: listingId },
        data: listingData,
      });
    }

    for (const [index, url] of sample.images.entries()) {
      const imageKitFileId =
        index === 0 ? `seed-${sample.key}` : `seed-${sample.key}-${index + 1}`;
      await prisma.media.upsert({
        where: { imageKitFileId },
        update: {
          url,
          thumbnailUrl: url,
          propertyId,
          listingId,
          sortOrder: index,
        },
        create: {
          imageKitFileId,
          url,
          thumbnailUrl: url,
          fileType: 'image/jpeg',
          mediaType: MediaType.IMAGE,
          sortOrder: index,
          propertyId,
          listingId,
        },
      });
    }
  }

  const firstListingMedia = await prisma.media.findUnique({
    where: { imageKitFileId: 'seed-glass-pavilion' },
  });
  const listingId = firstListingMedia?.listingId;

  if (listingId) {
    const conversation = await prisma.conversation.upsert({
      where: {
        listingId_buyerId: {
          listingId,
          buyerId: users.buyer.id,
        },
      },
      update: {
        listerId: users.owner.id,
      },
      create: {
        listingId,
        buyerId: users.buyer.id,
        listerId: users.owner.id,
        lastMessageAt: new Date(),
        buyerLastReadAt: new Date(),
      },
    });

    const existingMessage = await prisma.message.findFirst({
      where: { conversationId: conversation.id },
    });
    if (!existingMessage) {
      await prisma.message.create({
        data: {
          conversationId: conversation.id,
          senderId: users.buyer.id,
          body: 'Is the Ewet duplex still available for inspection this weekend?',
        },
      });
    }

    await prisma.savedListing.upsert({
      where: {
        userId_listingId: {
          userId: users.buyer.id,
          listingId,
        },
      },
      update: {},
      create: {
        userId: users.buyer.id,
        listingId,
      },
    });
  }

  const pendingListingKey = 'pending-osongama-flat';
  const pendingListingMedia = await prisma.media.findUnique({
    where: { imageKitFileId: `seed-${pendingListingKey}` },
  });
  const pendingPropertyData = {
    type: PropertyType.APARTMENT,
    address: '18 Osongama Close',
    city: 'Osongama',
    state: 'Akwa Ibom',
    country: 'NG',
    latitude: 5.0024,
    longitude: 7.8971,
    bedrooms: 2,
    bathrooms: 2,
    propertySize: 86,
    landSize: null as number | null,
    description:
      'Two-bedroom upstairs flat awaiting review. Newly tiled, prepaid meter, and a shared compound borehole.',
    amenities: ['Prepaid Meter', 'Tiled', 'Borehole', 'Wardrobes'],
  };

  let pendingPropertyId = pendingListingMedia?.propertyId ?? null;
  let pendingListingId = pendingListingMedia?.listingId ?? null;

  if (!pendingPropertyId) {
    const property = await prisma.property.create({
      data: {
        createdById: users.owner.id,
        ...pendingPropertyData,
      },
    });
    pendingPropertyId = property.id;
  } else {
    await prisma.property.update({
      where: { id: pendingPropertyId },
      data: pendingPropertyData,
    });
  }

  const pendingListingData = {
    userId: users.owner.id,
    transactionType: TransactionType.RENT,
    listedBy: ListedBy.OWNER,
    pricePeriod: PricePeriod.PER_YEAR,
    price: 1_500_000,
    agencyFee: null as number | null,
    legalFee: 150_000,
    currency: 'NGN',
    status: ListingStatus.PENDING_REVIEW,
    title: 'Osongama 2-Bed Flat (Pending Review)',
    description: pendingPropertyData.description,
    submittedAt: new Date(),
    approvedAt: null as Date | null,
    rejectedAt: null as Date | null,
    reviewNote: null as string | null,
  };

  if (!pendingListingId) {
    const listing = await prisma.listing.create({
      data: {
        propertyId: pendingPropertyId,
        ...pendingListingData,
      },
    });
    pendingListingId = listing.id;
  } else {
    await prisma.listing.update({
      where: { id: pendingListingId },
      data: pendingListingData,
    });
  }

  await prisma.media.upsert({
    where: { imageKitFileId: `seed-${pendingListingKey}` },
    update: {
      url: images.apartment,
      thumbnailUrl: images.apartment,
      propertyId: pendingPropertyId,
      listingId: pendingListingId,
      sortOrder: 0,
    },
    create: {
      imageKitFileId: `seed-${pendingListingKey}`,
      url: images.apartment,
      thumbnailUrl: images.apartment,
      fileType: 'image/jpeg',
      mediaType: MediaType.IMAGE,
      sortOrder: 0,
      propertyId: pendingPropertyId,
      listingId: pendingListingId,
    },
  });

  const roommates = await seedRoommates({
    ownerId: users.owner.id,
    agentId: users.agent.id,
    tenantId: users.tenant.id,
    buyerId: users.buyer.id,
    pendingId: pendingUser.id,
    passwordHash,
  });

  await seedHome();

  console.log(
    `Seeded ${listings.length} approved Uyo listings, 1 pending review, admin ${admin.email}, pending user ${pendingUser.email}; inquiry + saved listing for ${users.buyer.email}; ${roommates} roommate profiles`,
  );
}

async function seedHome() {
  await prisma.user.update({
    where: { email: 'seed@terrava.local' },
    data: {
      listerRole: ListedBy.AGENT,
      accountPurpose: AccountPurpose.LIST,
      featuredOnHome: true,
      homeSortOrder: 0,
    },
  });

  const slides = [
    {
      headline: "Explore the world's finest homes",
      imageUrl: images.villa,
      key: 'horizon-residence',
    },
    {
      headline: 'Find your next home',
      imageUrl: images.duplex,
      key: 'glass-pavilion',
    },
    {
      headline: 'The best homes, gathered for you',
      imageUrl: images.bungalow,
      key: 'cedar-slate',
    },
  ];

  for (const [index, slide] of slides.entries()) {
    const listingId = await listingIdFor(slide.key);
    const data = {
      imageUrl: slide.imageUrl,
      sortOrder: index,
      active: true,
      listingId,
    };
    const existing = await prisma.heroSlide.findFirst({
      where: { headline: slide.headline },
    });
    if (existing) {
      await prisma.heroSlide.update({ where: { id: existing.id }, data });
    } else {
      await prisma.heroSlide.create({
        data: { headline: slide.headline, ...data },
      });
    }
  }

  const sell = await prisma.promoCard.findFirst({
    where: { title: 'Looking to Sell?' },
  });
  if (!sell) {
    await prisma.promoCard.create({
      data: {
        icon: 'home_work',
        title: 'Looking to Sell?',
        body: 'Connect with millions of discerning property buyers, affluent clients and premier investors around the nation.',
        sortOrder: 0,
        active: true,
        buttons: {
          create: [
            {
              label: 'Get started now',
              action: PromoAction.LIST_PROPERTY,
              sortOrder: 0,
            },
            {
              label: 'Get free property valuation',
              action: PromoAction.LIST_PROPERTY,
              sortOrder: 1,
            },
          ],
        },
      },
    });
  }
}

async function listingIdFor(key: string) {
  const media = await prisma.media.findUnique({
    where: { imageKitFileId: `seed-${key}` },
    select: { listingId: true },
  });
  return media?.listingId ?? null;
}

async function seedRoommates(input: {
  ownerId: string;
  agentId: string;
  tenantId: string;
  buyerId: string;
  pendingId: string;
  passwordHash: string;
}) {
  const portraits = {
    ada: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=800&q=80',
    tunde:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80',
    grace:
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80',
    emem: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=800&q=80',
    samuel:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80',
    blessing:
      'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=800&q=80',
    idara:
      'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=800&q=80',
    kufre:
      'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=800&q=80',
  };

  const ada = await upsertUser({
    email: 'ada@terrava.local',
    name: 'Adaeze Nwankwo',
    passwordHash: input.passwordHash,
    profileImageUrl: portraits.ada,
  });
  const tunde = await upsertUser({
    email: 'tunde@terrava.local',
    name: 'Tunde Adeyemi',
    passwordHash: input.passwordHash,
    profileImageUrl: portraits.tunde,
    verificationStatus: VerificationStatus.UNVERIFIED,
  });
  const grace = await upsertUser({
    email: 'grace@terrava.local',
    name: 'Grace Essien',
    passwordHash: input.passwordHash,
    profileImageUrl: portraits.grace,
  });
  const emem = await upsertUser({
    email: 'emem@terrava.local',
    name: 'Emem George',
    passwordHash: input.passwordHash,
    profileImageUrl: portraits.emem,
  });
  const samuel = await upsertUser({
    email: 'samuel@terrava.local',
    name: 'Samuel Udoh',
    passwordHash: input.passwordHash,
    profileImageUrl: portraits.samuel,
  });
  const blessing = await upsertUser({
    email: 'blessing@terrava.local',
    name: 'Blessing Harry',
    passwordHash: input.passwordHash,
    profileImageUrl: portraits.blessing,
  });
  const idara = await upsertUser({
    email: 'idara@terrava.local',
    name: 'Idara Ekanem',
    passwordHash: input.passwordHash,
    profileImageUrl: portraits.idara,
  });
  const kufre = await upsertUser({
    email: 'kufre@terrava.local',
    name: 'Kufre Sunday',
    passwordHash: input.passwordHash,
    profileImageUrl: portraits.kufre,
  });

  const [itamRoomId, ewetRentId, wellingtonId] = await Promise.all([
    listingIdFor('itam-room'),
    listingIdFor('ewet-rent'),
    listingIdFor('wellington-rent'),
  ]);

  const profiles: Array<{
    userId: string;
    role: RoommateRole;
    area: string;
    radiusKm: number | null;
    monthlyAmount: number;
    moveInMonth: Date;
    bio: string;
    listingId: string | null;
    publishedAt: Date;
  }> = [
    {
      userId: input.tenantId,
      role: RoommateRole.HAVE_PLACE,
      area: 'Itam',
      radiusKm: null,
      monthlyAmount: 45_000,
      moveInMonth: month(2026, 11),
      bio: 'Moving out of an ensuite room in a quiet gated compound. Shared kitchen, prepaid meter, and the courtyard is calm after 9.',
      listingId: itamRoomId,
      publishedAt: daysAgo(1),
    },
    {
      userId: input.ownerId,
      role: RoommateRole.HAVE_PLACE,
      area: 'Ewet Housing',
      radiusKm: null,
      monthlyAmount: 80_000,
      moveInMonth: month(2026, 11),
      bio: 'Landlord on site. One room in the two-bed is free. Inverter and borehole, no smoking in the flat.',
      listingId: ewetRentId,
      publishedAt: daysAgo(2),
    },
    {
      userId: input.agentId,
      role: RoommateRole.HAVE_PLACE,
      area: 'Wellington Bassey',
      radiusKm: null,
      monthlyAmount: 95_000,
      moveInMonth: month(2026, 12),
      bio: 'Looking for one person to share the Wellington flat. Newly painted, wardrobes in every room, close to the ring road.',
      listingId: wellingtonId,
      publishedAt: daysAgo(3),
    },
    {
      userId: input.buyerId,
      role: RoommateRole.NEED_PLACE,
      area: 'Ewet Housing',
      radiusKm: 15,
      monthlyAmount: 90_000,
      moveInMonth: month(2026, 11),
      bio: 'Working in Uyo and want a quiet estate. I cook, I am out by 8, and I can move in next month.',
      listingId: null,
      publishedAt: daysAgo(0),
    },
    {
      userId: input.pendingId,
      role: RoommateRole.NEED_PLACE,
      area: 'Osongama',
      radiusKm: 5,
      monthlyAmount: 50_000,
      moveInMonth: month(2026, 10),
      bio: 'NYSC in Uyo. I need a room near Osongama and can pay as soon as the month starts.',
      listingId: null,
      publishedAt: daysAgo(4),
    },
    {
      userId: ada.id,
      role: RoommateRole.NEED_PLACE,
      area: 'Shelter Afrique',
      radiusKm: 15,
      monthlyAmount: 120_000,
      moveInMonth: month(2026, 12),
      bio: 'Product designer, usually home by evening. I want a clean flat and I am fine sharing a kitchen.',
      listingId: null,
      publishedAt: daysAgo(5),
    },
    {
      userId: tunde.id,
      role: RoommateRole.HAVE_PLACE,
      area: 'Shelter Afrique',
      radiusKm: null,
      monthlyAmount: 110_000,
      moveInMonth: month(2027, 1),
      bio: 'Spare room in a family house off Atiku Abubakar. Gated street, study you can use, no parties.',
      listingId: null,
      publishedAt: daysAgo(6),
    },
    {
      userId: grace.id,
      role: RoommateRole.NEED_PLACE,
      area: 'Aka Offot',
      radiusKm: 30,
      monthlyAmount: 70_000,
      moveInMonth: month(2026, 11),
      bio: 'Nurse on shift work. I need somewhere I can sleep in the daytime. Budget is firm.',
      listingId: null,
      publishedAt: daysAgo(7),
    },
    {
      userId: emem.id,
      role: RoommateRole.HAVE_PLACE,
      area: 'Itam',
      radiusKm: null,
      monthlyAmount: 40_000,
      moveInMonth: month(2026, 10),
      bio: 'Room in a compound of four. Shared kitchen, borehole, and a generator we run in the evening.',
      listingId: null,
      publishedAt: daysAgo(8),
    },
    {
      userId: samuel.id,
      role: RoommateRole.NEED_PLACE,
      area: 'Aka Offot',
      radiusKm: 5,
      monthlyAmount: 65_000,
      moveInMonth: month(2026, 12),
      bio: 'Lecturer at the university. Quiet, no smoking, and I would rather be walking distance from Aka Road.',
      listingId: null,
      publishedAt: daysAgo(9),
    },
    {
      userId: blessing.id,
      role: RoommateRole.HAVE_PLACE,
      area: 'Ewet Housing',
      radiusKm: null,
      monthlyAmount: 75_000,
      moveInMonth: month(2026, 11),
      bio: 'I have the second bedroom in a bungalow. Fruit trees, borehole, and the street is residential.',
      listingId: null,
      publishedAt: daysAgo(10),
    },
    {
      userId: idara.id,
      role: RoommateRole.NEED_PLACE,
      area: 'Wellington Bassey',
      radiusKm: 15,
      monthlyAmount: 100_000,
      moveInMonth: month(2027, 1),
      bio: 'Moving back to Uyo in January. I work from home two days a week and I keep the place tidy.',
      listingId: null,
      publishedAt: daysAgo(11),
    },
    {
      userId: kufre.id,
      role: RoommateRole.HAVE_PLACE,
      area: 'Osongama',
      radiusKm: null,
      monthlyAmount: 55_000,
      moveInMonth: month(2026, 12),
      bio: 'Self-contained room behind the main house. You get your own entrance, and rent includes water.',
      listingId: null,
      publishedAt: daysAgo(12),
    },
  ];

  for (const profile of profiles) {
    const data = {
      role: profile.role,
      area: profile.area,
      radiusKm: profile.radiusKm,
      monthlyAmount: profile.monthlyAmount,
      moveInMonth: profile.moveInMonth,
      bio: profile.bio,
      listingId: profile.listingId,
      status: RoommateProfileStatus.LIVE,
      publishedAt: profile.publishedAt,
    };
    await prisma.roommateProfile.upsert({
      where: { userId: profile.userId },
      update: data,
      create: { userId: profile.userId, ...data },
    });
  }

  const pairKey = [input.buyerId, input.tenantId].sort().join(':');
  const [firstId, secondId] = pairKey.split(':') as [string, string];
  const thread = await prisma.conversation.upsert({
    where: { pairKey },
    update: { kind: ConversationKind.ROOMMATE },
    create: {
      kind: ConversationKind.ROOMMATE,
      pairKey,
      buyerId: firstId,
      listerId: secondId,
      lastMessageAt: new Date(),
      buyerLastReadAt: new Date(),
    },
  });
  const existingThreadMessage = await prisma.message.findFirst({
    where: { conversationId: thread.id },
  });
  if (!existingThreadMessage) {
    await prisma.message.create({
      data: {
        conversationId: thread.id,
        senderId: input.buyerId,
        body: 'Is the Itam ensuite still open for November? I can come by this weekend.',
      },
    });
  }

  return profiles.length;
}

function month(year: number, monthNumber: number) {
  return new Date(Date.UTC(year, monthNumber - 1, 1));
}

function daysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
