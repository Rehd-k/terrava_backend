import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AccountStatus,
  ListedBy,
  ListingStatus,
  MediaType,
  Prisma,
  PromoAction,
  type Listing,
  type Media,
  type PromoButton,
  type PromoCard,
  type Property,
} from '../generated/client.js';
import { MapListingPinDto } from '../listings/dto/map-listing-pin.dto.js';
import {
  buildApprovedListingWhere,
  listingPinInclude,
} from '../listings/listing-query.builder.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  CreateHeroSlideDto,
  CreatePopularSearchDto,
  CreatePromoCardDto,
  CreateStoryDto,
  PromoButtonInputDto,
  UpdateFeaturedAgentDto,
  UpdateHeroSlideDto,
  UpdatePopularSearchDto,
  UpdatePromoCardDto,
  UpdateStoryDto,
} from './dto/home.dto.js';
import {
  BUILTIN_SELL_CARD,
  HERO_FALLBACK_HEADLINES,
  recommendListings,
  resolvePopularSearches,
  yearsOnPlatform,
  type RecommendationCandidate,
} from './home.logic.js';

const HERO_FALLBACK_IMAGES = [
  'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1600&q=80',
];

const agentSelect = {
  id: true,
  name: true,
  email: true,
  profileImageUrl: true,
  createdAt: true,
  featuredOnHome: true,
  homeSortOrder: true,
  _count: {
    select: {
      listings: { where: { status: ListingStatus.APPROVED } },
    },
  },
} satisfies Prisma.UserSelect;

type AgentRow = Prisma.UserGetPayload<{ select: typeof agentSelect }>;

type PinListing = Listing & { property: Property; media: Media[] };

function toNumber(value: { toNumber(): number } | number | null | undefined) {
  if (value == null) return 0;
  return typeof value === 'number' ? value : value.toNumber();
}

function blankToNull(value: string | null | undefined): string | null | undefined {
  if (value === undefined) return undefined;
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

@Injectable()
export class HomeService {
  constructor(private readonly prisma: PrismaService) {}

  async feed(userId?: string | null) {
    const [slides, recommendations, promos, agents, stories, popularSearches] =
      await Promise.all([
        this.publicSlides(),
        this.recommendations(userId),
        this.publicPromos(),
        this.publicAgents(),
        this.publicStories(),
        this.popularSearches(),
      ]);

    return {
      slides,
      recommendations,
      promos,
      agents,
      stories,
      popularSearches,
    };
  }

  async agentProfile(id: string) {
    const agent = await this.prisma.user.findFirst({
      where: {
        id,
        listerRole: ListedBy.AGENT,
        accountStatus: AccountStatus.ACTIVE,
      },
      select: agentSelect,
    });
    if (!agent) {
      throw new NotFoundException('Agent not found');
    }

    const listings = await this.prisma.listing.findMany({
      where: { userId: id, status: ListingStatus.APPROVED },
      include: listingPinInclude,
      orderBy: { updatedAt: 'desc' },
    });

    return {
      agent: this.toAgentCard(agent),
      listings: listings.map((listing) => MapListingPinDto.from(listing)),
    };
  }

  async subscribe(email: string) {
    const normalized = email.trim().toLowerCase();
    try {
      await this.prisma.newsletterSubscriber.create({
        data: { email: normalized },
      });
      return { status: 'subscribed' as const };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        return { status: 'already_subscribed' as const };
      }
      throw error;
    }
  }

  async listSlides() {
    const slides = await this.prisma.heroSlide.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return slides.map((slide) => this.toAdminSlide(slide));
  }

  async createSlide(dto: CreateHeroSlideDto) {
    await this.assertListing(dto.listingId);
    const sortOrder = dto.sortOrder ?? (await this.nextSort('heroSlide'));
    const slide = await this.prisma.heroSlide.create({
      data: {
        imageUrl: dto.imageUrl,
        headline: dto.headline.trim(),
        active: dto.active ?? true,
        sortOrder,
        listingId: blankToNull(dto.listingId) ?? null,
      },
    });
    return this.toAdminSlide(slide);
  }

  async updateSlide(id: string, dto: UpdateHeroSlideDto) {
    await this.requireSlide(id);
    await this.assertListing(dto.listingId);
    const slide = await this.prisma.heroSlide.update({
      where: { id },
      data: {
        ...(dto.imageUrl !== undefined ? { imageUrl: dto.imageUrl } : {}),
        ...(dto.headline !== undefined ? { headline: dto.headline.trim() } : {}),
        ...(dto.active !== undefined ? { active: dto.active } : {}),
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
        ...(dto.listingId !== undefined
          ? { listingId: blankToNull(dto.listingId) }
          : {}),
      },
    });
    return this.toAdminSlide(slide);
  }

  async reorderSlides(ids: string[]) {
    await this.reorder('heroSlide', ids);
    return this.listSlides();
  }

  async listPromos() {
    const cards = await this.prisma.promoCard.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: { buttons: { orderBy: { sortOrder: 'asc' } } },
    });
    return cards.map((card) => this.toAdminPromo(card));
  }

  async createPromo(dto: CreatePromoCardDto) {
    this.assertButtons(dto.buttons);
    const sortOrder = dto.sortOrder ?? (await this.nextSort('promoCard'));
    const card = await this.prisma.promoCard.create({
      data: {
        icon: dto.icon,
        title: dto.title.trim(),
        body: dto.body.trim(),
        active: dto.active ?? true,
        sortOrder,
        buttons: { create: this.buttonRows(dto.buttons) },
      },
      include: { buttons: { orderBy: { sortOrder: 'asc' } } },
    });
    return this.toAdminPromo(card);
  }

  async updatePromo(id: string, dto: UpdatePromoCardDto) {
    await this.requirePromo(id);
    if (dto.buttons) this.assertButtons(dto.buttons);
    const card = await this.prisma.$transaction(async (tx) => {
      if (dto.buttons) {
        await tx.promoButton.deleteMany({ where: { cardId: id } });
      }
      return tx.promoCard.update({
        where: { id },
        data: {
          ...(dto.icon !== undefined ? { icon: dto.icon } : {}),
          ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
          ...(dto.body !== undefined ? { body: dto.body.trim() } : {}),
          ...(dto.active !== undefined ? { active: dto.active } : {}),
          ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
          ...(dto.buttons
            ? { buttons: { create: this.buttonRows(dto.buttons) } }
            : {}),
        },
        include: { buttons: { orderBy: { sortOrder: 'asc' } } },
      });
    });
    return this.toAdminPromo(card);
  }

  async reorderPromos(ids: string[]) {
    await this.reorder('promoCard', ids);
    return this.listPromos();
  }

  async listStories() {
    const stories = await this.prisma.story.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return stories.map((story) => this.toAdminStory(story));
  }

  async createStory(dto: CreateStoryDto) {
    const sortOrder = dto.sortOrder ?? (await this.nextSort('story'));
    const story = await this.prisma.story.create({
      data: {
        title: dto.title.trim(),
        mediaType: dto.mediaType,
        mediaUrl: dto.mediaUrl,
        thumbnailUrl: blankToNull(dto.thumbnailUrl) ?? null,
        linkUrl: dto.linkUrl,
        active: dto.active ?? true,
        sortOrder,
      },
    });
    return this.toAdminStory(story);
  }

  async updateStory(id: string, dto: UpdateStoryDto) {
    await this.requireStory(id);
    const story = await this.prisma.story.update({
      where: { id },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.mediaType !== undefined ? { mediaType: dto.mediaType } : {}),
        ...(dto.mediaUrl !== undefined ? { mediaUrl: dto.mediaUrl } : {}),
        ...(dto.thumbnailUrl !== undefined
          ? { thumbnailUrl: blankToNull(dto.thumbnailUrl) }
          : {}),
        ...(dto.linkUrl !== undefined ? { linkUrl: dto.linkUrl } : {}),
        ...(dto.active !== undefined ? { active: dto.active } : {}),
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
      },
    });
    return this.toAdminStory(story);
  }

  async reorderStories(ids: string[]) {
    await this.reorder('story', ids);
    return this.listStories();
  }

  async listPopularTerms() {
    const terms = await this.prisma.popularSearchTerm.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return terms.map((term) => ({
      id: term.id,
      label: term.label,
      query: term.query,
      sortOrder: term.sortOrder,
      active: term.active,
    }));
  }

  async createPopularTerm(dto: CreatePopularSearchDto) {
    const sortOrder =
      dto.sortOrder ?? (await this.nextSort('popularSearchTerm'));
    const term = await this.prisma.popularSearchTerm.create({
      data: {
        label: dto.label.trim(),
        query: dto.query.trim(),
        active: dto.active ?? true,
        sortOrder,
      },
    });
    return {
      id: term.id,
      label: term.label,
      query: term.query,
      sortOrder: term.sortOrder,
      active: term.active,
    };
  }

  async updatePopularTerm(id: string, dto: UpdatePopularSearchDto) {
    await this.requireTerm(id);
    const term = await this.prisma.popularSearchTerm.update({
      where: { id },
      data: {
        ...(dto.label !== undefined ? { label: dto.label.trim() } : {}),
        ...(dto.query !== undefined ? { query: dto.query.trim() } : {}),
        ...(dto.active !== undefined ? { active: dto.active } : {}),
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
      },
    });
    return {
      id: term.id,
      label: term.label,
      query: term.query,
      sortOrder: term.sortOrder,
      active: term.active,
    };
  }

  async reorderPopularTerms(ids: string[]) {
    await this.reorder('popularSearchTerm', ids);
    return this.listPopularTerms();
  }

  async listAgents() {
    const agents = await this.prisma.user.findMany({
      where: { listerRole: ListedBy.AGENT },
      select: agentSelect,
      orderBy: [{ homeSortOrder: 'asc' }, { name: 'asc' }],
    });
    return agents.map((agent) => this.toAdminAgent(agent));
  }

  async updateAgent(id: string, dto: UpdateFeaturedAgentDto) {
    const agent = await this.prisma.user.findFirst({
      where: { id, listerRole: ListedBy.AGENT },
      select: { id: true },
    });
    if (!agent) {
      throw new NotFoundException('Agent not found');
    }
    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.featuredOnHome !== undefined
          ? { featuredOnHome: dto.featuredOnHome }
          : {}),
        ...(dto.homeSortOrder !== undefined
          ? { homeSortOrder: dto.homeSortOrder }
          : {}),
      },
      select: agentSelect,
    });
    return this.toAdminAgent(updated);
  }

  async reorderAgents(ids: string[]) {
    const agents = await this.prisma.user.findMany({
      where: { id: { in: ids }, listerRole: ListedBy.AGENT },
      select: { id: true },
    });
    if (agents.length !== ids.length) {
      throw new BadRequestException('One or more agents were not found');
    }
    await this.prisma.$transaction(
      ids.map((id, index) =>
        this.prisma.user.update({
          where: { id },
          data: { homeSortOrder: index, featuredOnHome: true },
        }),
      ),
    );
    return this.listAgents();
  }

  async listSubscribers() {
    const rows = await this.prisma.newsletterSubscriber.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return rows.map((row) => ({
      id: row.id,
      email: row.email,
      createdAt: row.createdAt,
    }));
  }

  private async publicSlides() {
    const slides = await this.prisma.heroSlide.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' },
    });
    if (slides.length > 0) {
      const captions = await this.listingCaptions(
        slides
          .map((slide) => slide.listingId)
          .filter((id): id is string => !!id),
      );
      return slides.map((slide) => ({
        id: slide.id,
        imageUrl: slide.imageUrl,
        headline: slide.headline,
        sortOrder: slide.sortOrder,
        listingId: slide.listingId,
        caption: slide.listingId ? (captions.get(slide.listingId) ?? null) : null,
      }));
    }

    const listings = await this.prisma.listing.findMany({
      where: { status: ListingStatus.APPROVED },
      include: listingPinInclude,
      orderBy: { updatedAt: 'desc' },
      take: 12,
    });
    const fromListings = listings
      .map((listing) => {
        const pin = MapListingPinDto.from(listing);
        return pin.thumbnailUrl
          ? {
              listingId: listing.id,
              imageUrl: pin.thumbnailUrl,
              title: listing.title,
            }
          : null;
      })
      .filter(
        (
          slide,
        ): slide is { listingId: string; imageUrl: string; title: string } =>
          !!slide,
      )
      .slice(0, 3);

    if (fromListings.length > 0) {
      return fromListings.map((slide, index) => ({
        id: `fallback-${slide.listingId}`,
        imageUrl: slide.imageUrl,
        headline: HERO_FALLBACK_HEADLINES[index % HERO_FALLBACK_HEADLINES.length]!,
        sortOrder: index,
        listingId: slide.listingId,
        caption: slide.title,
      }));
    }

    return HERO_FALLBACK_IMAGES.map((imageUrl, index) => ({
      id: `fallback-image-${index}`,
      imageUrl,
      headline: HERO_FALLBACK_HEADLINES[index]!,
      sortOrder: index,
      listingId: null,
      caption: null,
    }));
  }

  private async listingCaptions(ids: string[]) {
    const unique = [...new Set(ids)];
    if (unique.length === 0) return new Map<string, string>();
    const listings = await this.prisma.listing.findMany({
      where: { id: { in: unique } },
      select: { id: true, title: true },
    });
    return new Map(listings.map((listing) => [listing.id, listing.title]));
  }

  private async recommendations(userId?: string | null) {
    if (!userId) {
      return { mode: 'guest' as const, listings: [] as MapListingPinDto[] };
    }

    const [views, listings] = await Promise.all([
      this.prisma.listingView.findMany({
        where: { userId },
        orderBy: { viewedAt: 'desc' },
        take: 20,
        include: { listing: { include: { property: true } } },
      }),
      this.prisma.listing.findMany({
        where: { status: ListingStatus.APPROVED },
        include: listingPinInclude,
        orderBy: { updatedAt: 'desc' },
        take: 200,
      }),
    ]);

    const signals = views.map((view) => ({
      listingId: view.listingId,
      city: view.listing.property.city,
      propertyType: view.listing.property.type,
      transactionType: view.listing.transactionType,
      price: toNumber(view.listing.price),
    }));
    const candidates = listings.map((listing) =>
      this.toCandidate(listing as PinListing),
    );
    const result = recommendListings(userId, signals, candidates);
    return {
      mode: result.mode,
      listings: result.listings.map((item) => item.pin),
    };
  }

  private toCandidate(listing: PinListing): RecommendationCandidate & {
    pin: MapListingPinDto;
  } {
    return {
      listingId: listing.id,
      city: listing.property.city,
      propertyType: listing.property.type,
      transactionType: listing.transactionType,
      price: toNumber(listing.price),
      updatedAt: listing.updatedAt,
      pin: MapListingPinDto.from(listing),
    };
  }

  private async publicPromos() {
    const cards = await this.prisma.promoCard.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' },
      include: { buttons: { orderBy: { sortOrder: 'asc' } } },
    });
    if (cards.length > 0) {
      return cards.map((card) => this.toPromo(card));
    }
    const total = await this.prisma.promoCard.count();
    return total === 0 ? [BUILTIN_SELL_CARD] : [];
  }

  private async publicAgents() {
    let agents = await this.prisma.user.findMany({
      where: {
        listerRole: ListedBy.AGENT,
        accountStatus: AccountStatus.ACTIVE,
        featuredOnHome: true,
      },
      select: agentSelect,
      orderBy: [{ homeSortOrder: 'asc' }, { name: 'asc' }],
    });

    if (agents.length === 0) {
      agents = await this.prisma.user.findMany({
        where: {
          listerRole: ListedBy.AGENT,
          accountStatus: AccountStatus.ACTIVE,
          listings: { some: { status: ListingStatus.APPROVED } },
        },
        select: agentSelect,
      });
      agents.sort(
        (a, b) =>
          b._count.listings - a._count.listings || a.name.localeCompare(b.name),
      );
    }

    return agents.map((agent) => this.toAgentCard(agent));
  }

  private async publicStories() {
    const stories = await this.prisma.story.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' },
    });
    return stories.map((story) => ({
      id: story.id,
      title: story.title,
      mediaType: story.mediaType,
      mediaUrl: story.mediaUrl,
      thumbnailUrl: story.thumbnailUrl,
      linkUrl: story.linkUrl,
      sortOrder: story.sortOrder,
    }));
  }

  private async popularSearches() {
    const adminTerms = await this.prisma.popularSearchTerm.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' },
    });
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const grouped =
      adminTerms.length > 0
        ? []
        : await this.prisma.searchEvent.groupBy({
            by: ['query'],
            where: { createdAt: { gte: since } },
            _count: { query: true },
            orderBy: { _count: { query: 'desc' } },
            take: 8,
          });

    const terms = resolvePopularSearches(
      adminTerms,
      grouped.map((row) => ({ query: row.query })),
    ).slice(0, 8);
    return Promise.all(terms.map((term) => this.withSearchPreview(term)));
  }

  private async withSearchPreview(term: { label: string; query: string }) {
    const query = term.query.trim();
    if (!query) {
      return { ...term, imageUrl: null, listingCount: 0 };
    }
    const where = buildApprovedListingWhere({ q: query });
    const [listingCount, listing] = await Promise.all([
      this.prisma.listing.count({ where }),
      this.prisma.listing.findFirst({
        where,
        include: listingPinInclude,
        orderBy: { updatedAt: 'desc' },
      }),
    ]);
    return {
      label: term.label,
      query: term.query,
      imageUrl: listing ? MapListingPinDto.from(listing).thumbnailUrl : null,
      listingCount,
    };
  }

  private toAgentCard(agent: AgentRow) {
    return {
      id: agent.id,
      name: agent.name,
      profileImageUrl: agent.profileImageUrl,
      yearsOnPlatform: yearsOnPlatform(agent.createdAt),
      listingCount: agent._count.listings,
    };
  }

  private toAdminAgent(agent: AgentRow) {
    return {
      ...this.toAgentCard(agent),
      email: agent.email,
      featuredOnHome: agent.featuredOnHome,
      homeSortOrder: agent.homeSortOrder,
    };
  }

  private toAdminSlide(slide: {
    id: string;
    imageUrl: string;
    headline: string;
    sortOrder: number;
    listingId: string | null;
    active: boolean;
  }) {
    return {
      id: slide.id,
      imageUrl: slide.imageUrl,
      headline: slide.headline,
      sortOrder: slide.sortOrder,
      listingId: slide.listingId,
      active: slide.active,
    };
  }

  private toPromo(
    card: PromoCard & { buttons: PromoButton[] },
  ) {
    return {
      id: card.id,
      icon: card.icon,
      title: card.title,
      body: card.body,
      sortOrder: card.sortOrder,
      buttons: card.buttons.map((button) => ({
        id: button.id,
        label: button.label,
        action: button.action,
        value: button.value,
        sortOrder: button.sortOrder,
      })),
    };
  }

  private toAdminPromo(card: PromoCard & { buttons: PromoButton[] }) {
    return { ...this.toPromo(card), active: card.active };
  }

  private toAdminStory(story: {
    id: string;
    title: string;
    mediaType: MediaType;
    mediaUrl: string;
    thumbnailUrl: string | null;
    linkUrl: string;
    sortOrder: number;
    active: boolean;
  }) {
    return {
      id: story.id,
      title: story.title,
      mediaType: story.mediaType,
      mediaUrl: story.mediaUrl,
      thumbnailUrl: story.thumbnailUrl,
      linkUrl: story.linkUrl,
      sortOrder: story.sortOrder,
      active: story.active,
    };
  }

  private buttonRows(buttons: PromoButtonInputDto[]) {
    return buttons.map((button, index) => ({
      label: button.label.trim(),
      action: button.action,
      value: blankToNull(button.value) ?? null,
      sortOrder: index,
    }));
  }

  private assertButtons(buttons: PromoButtonInputDto[]) {
    if (buttons.length > 3) {
      throw new BadRequestException('A promo card can have at most 3 buttons');
    }
    for (const button of buttons) {
      const needsValue =
        button.action === PromoAction.OPEN_URL ||
        button.action === PromoAction.SEARCH ||
        button.action === PromoAction.OPEN_LISTING;
      if (needsValue && !button.value?.trim()) {
        throw new BadRequestException(
          'A link, search, or listing button needs a value',
        );
      }
    }
  }

  private async assertListing(listingId: string | null | undefined) {
    const id = blankToNull(listingId);
    if (!id) return;
    const listing = await this.prisma.listing.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!listing) {
      throw new BadRequestException('Listing not found');
    }
  }

  private async requireSlide(id: string) {
    const slide = await this.prisma.heroSlide.findUnique({ where: { id } });
    if (!slide) throw new NotFoundException('Slide not found');
    return slide;
  }

  private async requirePromo(id: string) {
    const card = await this.prisma.promoCard.findUnique({ where: { id } });
    if (!card) throw new NotFoundException('Promo card not found');
    return card;
  }

  private async requireStory(id: string) {
    const story = await this.prisma.story.findUnique({ where: { id } });
    if (!story) throw new NotFoundException('Story not found');
    return story;
  }

  private async requireTerm(id: string) {
    const term = await this.prisma.popularSearchTerm.findUnique({
      where: { id },
    });
    if (!term) throw new NotFoundException('Popular search not found');
    return term;
  }

  private async nextSort(
    model: 'heroSlide' | 'promoCard' | 'story' | 'popularSearchTerm',
  ) {
    const maxOf = async (
      aggregate: () => Promise<{ _max: { sortOrder: number | null } }>,
    ) => {
      const row = await aggregate();
      return (row._max.sortOrder ?? -1) + 1;
    };
    switch (model) {
      case 'heroSlide':
        return maxOf(() =>
          this.prisma.heroSlide.aggregate({ _max: { sortOrder: true } }),
        );
      case 'promoCard':
        return maxOf(() =>
          this.prisma.promoCard.aggregate({ _max: { sortOrder: true } }),
        );
      case 'story':
        return maxOf(() =>
          this.prisma.story.aggregate({ _max: { sortOrder: true } }),
        );
      case 'popularSearchTerm':
        return maxOf(() =>
          this.prisma.popularSearchTerm.aggregate({
            _max: { sortOrder: true },
          }),
        );
    }
  }

  private async reorder(
    model: 'heroSlide' | 'promoCard' | 'story' | 'popularSearchTerm',
    ids: string[],
  ) {
    if (ids.length === 0) return;
    const found = await this.findIds(model, ids);
    if (found.length !== ids.length) {
      throw new BadRequestException('One or more items were not found');
    }
    await this.prisma.$transaction(
      ids.map((id, index) => this.updateSort(model, id, index)),
    );
  }

  private findIds(
    model: 'heroSlide' | 'promoCard' | 'story' | 'popularSearchTerm',
    ids: string[],
  ) {
    const where = { id: { in: ids } };
    switch (model) {
      case 'heroSlide':
        return this.prisma.heroSlide.findMany({ where, select: { id: true } });
      case 'promoCard':
        return this.prisma.promoCard.findMany({ where, select: { id: true } });
      case 'story':
        return this.prisma.story.findMany({ where, select: { id: true } });
      case 'popularSearchTerm':
        return this.prisma.popularSearchTerm.findMany({
          where,
          select: { id: true },
        });
    }
  }

  private updateSort(
    model: 'heroSlide' | 'promoCard' | 'story' | 'popularSearchTerm',
    id: string,
    sortOrder: number,
  ) {
    const data = { sortOrder };
    switch (model) {
      case 'heroSlide':
        return this.prisma.heroSlide.update({ where: { id }, data });
      case 'promoCard':
        return this.prisma.promoCard.update({ where: { id }, data });
      case 'story':
        return this.prisma.story.update({ where: { id }, data });
      case 'popularSearchTerm':
        return this.prisma.popularSearchTerm.update({ where: { id }, data });
    }
  }
}
