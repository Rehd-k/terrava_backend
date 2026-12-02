import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AccountStatus,
  ConversationKind,
  ListingStatus,
  Prisma,
  RoommateProfileStatus,
  RoommateRole,
  RoommateSwipeDirection,
  type RoommateReportReason,
} from '../generated/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  AdminRoommateReportDto,
  MyRoommateProfileDto,
  MyRoommateResponseDto,
  PublishRoommateDto,
  RoommateCardDto,
  RoommateListingLinkDto,
  RoommatePageDto,
  RoommateProfileViewDto,
  RoommateSwipeResultDto,
  RoommateThreadContextDto,
  SwipeRoommateDto,
} from './dto/roommate.dto.js';
import {
  formatMoveInMonth,
  normalizePassReason,
  normalizePublish,
  oppositeRole,
  roommatePairKey,
  ROOMMATE_PAGE_SIZE,
} from './roommate-rules.js';

const profileInclude = {
  user: true,
  listing: { include: { property: true } },
} satisfies Prisma.RoommateProfileInclude;

type ProfileRecord = Prisma.RoommateProfileGetPayload<{
  include: typeof profileInclude;
}>;

@Injectable()
export class RoommatesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    viewerId: string | null,
    cursor: string | undefined,
  ): Promise<RoommatePageDto> {
    const viewerRole = await this.viewerLiveRole(viewerId);
    const decoded = this.decodeCursor(cursor);
    const where: Prisma.RoommateProfileWhereInput = {
      status: RoommateProfileStatus.LIVE,
      user: {
        accountStatus: AccountStatus.ACTIVE,
        ...(viewerId
          ? { roommateSwipesReceived: { none: { actorId: viewerId } } }
          : {}),
      },
      ...(viewerId
        ? {
            userId: { not: viewerId },
            reports: { none: { reporterId: viewerId } },
          }
        : {}),
      ...(viewerRole ? { role: oppositeRole(viewerRole) } : {}),
      ...(decoded
        ? {
            OR: [
              { publishedAt: { lt: decoded.publishedAt } },
              {
                publishedAt: decoded.publishedAt,
                id: { lt: decoded.id },
              },
            ],
          }
        : {}),
    };

    const rows = await this.prisma.roommateProfile.findMany({
      where,
      include: profileInclude,
      orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
      take: ROOMMATE_PAGE_SIZE + 1,
    });

    const page = rows.slice(0, ROOMMATE_PAGE_SIZE);
    const last = page.at(-1);
    return {
      items: page.map((profile) => this.toCard(profile)),
      nextCursor:
        rows.length > ROOMMATE_PAGE_SIZE && last
          ? `${last.publishedAt.toISOString()}|${last.id}`
          : null,
    };
  }

  async getPublic(
    viewerId: string | null,
    userId: string,
  ): Promise<RoommateProfileViewDto> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('Profile not found');
    }

    const base = {
      userId: user.id,
      name: user.name,
      profileImageUrl: user.profileImageUrl,
    };

    if (viewerId === userId) {
      return { available: false, self: true, matched: false, card: null, ...base };
    }

    const profile = await this.prisma.roommateProfile.findUnique({
      where: { userId },
      include: profileInclude,
    });
    const viewerRole = await this.viewerLiveRole(viewerId);
    const reported = profile
      ? await this.hasReport(viewerId, profile.id)
      : false;

    if (
      !profile ||
      !this.isVisible(profile, viewerId, viewerRole, reported)
    ) {
      return {
        available: false,
        self: false,
        matched: false,
        card: null,
        ...base,
      };
    }

    const matched =
      viewerId != null && (await this.isMutualLike(viewerId, userId));

    return {
      available: true,
      self: false,
      matched,
      card: this.toCard(profile),
      ...base,
    };
  }

  async getMine(userId: string): Promise<MyRoommateResponseDto> {
    const profile = await this.prisma.roommateProfile.findUnique({
      where: { userId },
      include: profileInclude,
    });
    return { profile: profile ? this.toMine(profile) : null };
  }

  async publish(
    userId: string,
    dto: PublishRoommateDto,
  ): Promise<MyRoommateProfileDto> {
    const normalized = normalizePublish(dto);
    if ('error' in normalized) {
      throw new BadRequestException(normalized.error);
    }

    if (normalized.listingId) {
      const listing = await this.prisma.listing.findFirst({
        where: {
          id: normalized.listingId,
          userId,
          status: ListingStatus.APPROVED,
        },
        select: { id: true },
      });
      if (!listing) {
        throw new BadRequestException('Link one of your live listings');
      }
    }

    const existing = await this.prisma.roommateProfile.findUnique({
      where: { userId },
      select: { id: true, status: true },
    });
    const now = new Date();
    const data = {
      role: normalized.role,
      area: normalized.area,
      radiusKm: normalized.radiusKm,
      monthlyAmount: new Prisma.Decimal(normalized.monthlyAmount),
      moveInMonth: normalized.moveInMonth,
      bio: normalized.bio,
      listingId: normalized.listingId,
      status: RoommateProfileStatus.LIVE,
    };

    const saved = await this.prisma.roommateProfile.upsert({
      where: { userId },
      create: {
        userId,
        ...data,
        publishedAt: now,
      },
      update: {
        ...data,
        ...(existing?.status === RoommateProfileStatus.HIDDEN
          ? { publishedAt: now }
          : {}),
      },
      include: profileInclude,
    });

    return this.toMine(saved);
  }

  async takeDown(userId: string): Promise<MyRoommateProfileDto> {
    const existing = await this.prisma.roommateProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('You do not have a roommate profile');
    }

    const saved = await this.prisma.roommateProfile.update({
      where: { userId },
      data: { status: RoommateProfileStatus.HIDDEN },
      include: profileInclude,
    });
    return this.toMine(saved);
  }

  async report(
    reporterId: string,
    userId: string,
    reason: RoommateReportReason,
  ): Promise<void> {
    const view = await this.getPublic(reporterId, userId);
    if (!view.available) {
      throw new ForbiddenException('This profile is not available');
    }

    const profile = await this.prisma.roommateProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    try {
      await this.prisma.roommateReport.create({
        data: { profileId: profile.id, reporterId, reason },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('You already reported this profile');
      }
      throw error;
    }
  }

  async swipe(
    actorId: string,
    targetUserId: string,
    dto: SwipeRoommateDto,
  ): Promise<RoommateSwipeResultDto> {
    if (actorId === targetUserId) {
      throw new BadRequestException('You cannot swipe on yourself');
    }

    const viewerRole = await this.viewerLiveRole(actorId);
    if (!viewerRole) {
      throw new ForbiddenException(
        'Publish your roommate profile before you swipe',
      );
    }

    const view = await this.getPublic(actorId, targetUserId);
    if (!view.available) {
      throw new ForbiddenException('This profile is not available');
    }

    let reason: string | null = null;
    if (dto.direction === RoommateSwipeDirection.PASS) {
      const normalized = normalizePassReason(dto.reason);
      if (typeof normalized === 'object' && normalized !== null) {
        throw new BadRequestException(normalized.error);
      }
      reason = normalized;
    }

    await this.prisma.roommateSwipe.upsert({
      where: { actorId_targetId: { actorId, targetId: targetUserId } },
      create: {
        actorId,
        targetId: targetUserId,
        direction: dto.direction,
        reason,
      },
      update: {
        direction: dto.direction,
        reason,
      },
    });

    if (dto.direction !== RoommateSwipeDirection.LIKE) {
      return {
        direction: dto.direction,
        matched: false,
        conversationId: null,
      };
    }

    const matched = await this.isMutualLike(actorId, targetUserId);
    if (!matched) {
      return {
        direction: RoommateSwipeDirection.LIKE,
        matched: false,
        conversationId: null,
      };
    }

    return {
      direction: RoommateSwipeDirection.LIKE,
      matched: true,
      conversationId: await this.ensureRoommateConversation(
        actorId,
        targetUserId,
      ),
    };
  }

  async assertCanMessage(viewerId: string, otherUserId: string): Promise<void> {
    if (viewerId === otherUserId) {
      throw new BadRequestException('You cannot message yourself');
    }
    const view = await this.getPublic(viewerId, otherUserId);
    if (!view.available) {
      throw new ForbiddenException('This profile is not available');
    }
    if (!view.matched) {
      throw new ForbiddenException(
        'Match with this roommate before you can message them',
      );
    }
  }

  async threadContexts(
    viewerId: string,
    otherUserIds: string[],
  ): Promise<Map<string, RoommateThreadContextDto>> {
    const unique = [...new Set(otherUserIds)];
    const contexts = new Map<string, RoommateThreadContextDto>();
    if (unique.length === 0) {
      return contexts;
    }

    const [viewerRole, profiles] = await Promise.all([
      this.viewerLiveRole(viewerId),
      this.prisma.roommateProfile.findMany({
        where: { userId: { in: unique } },
        include: profileInclude,
      }),
    ]);
    const reports = await this.prisma.roommateReport.findMany({
      where: {
        reporterId: viewerId,
        profileId: { in: profiles.map((profile) => profile.id) },
      },
      select: { profileId: true },
    });
    const reported = new Set(reports.map((report) => report.profileId));
    const byUser = new Map(profiles.map((profile) => [profile.userId, profile]));

    for (const otherUserId of unique) {
      const profile = byUser.get(otherUserId);
      if (
        !profile ||
        !this.isVisible(profile, viewerId, viewerRole, reported.has(profile.id))
      ) {
        contexts.set(otherUserId, RoommateThreadContextDto.unavailable());
        continue;
      }
      const card = this.toCard(profile);
      contexts.set(otherUserId, {
        available: true,
        role: card.role,
        area: card.area,
        radiusKm: card.radiusKm,
        monthlyAmount: card.monthlyAmount,
        moveInMonth: card.moveInMonth,
        listing: card.listing,
      });
    }

    return contexts;
  }

  async adminQueue(): Promise<AdminRoommateReportDto[]> {
    const profiles = await this.prisma.roommateProfile.findMany({
      where: { reports: { some: { dismissedAt: null } } },
      include: {
        user: true,
        reports: {
          include: { reporter: true },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return profiles.map((profile) => this.toAdminReport(profile));
  }

  async adminReport(userId: string): Promise<AdminRoommateReportDto> {
    const profile = await this.prisma.roommateProfile.findUnique({
      where: { userId },
      include: {
        user: true,
        reports: {
          include: { reporter: true },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!profile) {
      throw new NotFoundException('Profile not found');
    }
    return this.toAdminReport(profile);
  }

  async dismissReports(userId: string): Promise<AdminRoommateReportDto> {
    const profile = await this.prisma.roommateProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    await this.prisma.roommateReport.updateMany({
      where: { profileId: profile.id, dismissedAt: null },
      data: { dismissedAt: new Date() },
    });
    return this.adminReport(userId);
  }

  async adminTakeDown(userId: string): Promise<AdminRoommateReportDto> {
    const profile = await this.prisma.roommateProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    await this.prisma.roommateProfile.update({
      where: { userId },
      data: { status: RoommateProfileStatus.HIDDEN },
    });
    return this.adminReport(userId);
  }

  private async viewerLiveRole(
    viewerId: string | null,
  ): Promise<RoommateRole | null> {
    if (!viewerId) {
      return null;
    }
    const profile = await this.prisma.roommateProfile.findUnique({
      where: { userId: viewerId },
      include: { user: { select: { accountStatus: true } } },
    });
    if (
      !profile ||
      profile.status !== RoommateProfileStatus.LIVE ||
      profile.user.accountStatus !== AccountStatus.ACTIVE
    ) {
      return null;
    }
    return profile.role;
  }

  private async isMutualLike(a: string, b: string): Promise<boolean> {
    const rows = await this.prisma.roommateSwipe.findMany({
      where: {
        direction: RoommateSwipeDirection.LIKE,
        OR: [
          { actorId: a, targetId: b },
          { actorId: b, targetId: a },
        ],
      },
      select: { actorId: true },
    });
    const actors = new Set(rows.map((row) => row.actorId));
    return actors.has(a) && actors.has(b);
  }

  private async ensureRoommateConversation(
    a: string,
    b: string,
  ): Promise<string> {
    const pairKey = roommatePairKey(a, b);
    const [buyerId, listerId] = pairKey.split(':') as [string, string];
    const existing = await this.prisma.conversation.findUnique({
      where: { pairKey },
      select: { id: true },
    });
    if (existing) {
      return existing.id;
    }

    try {
      const created = await this.prisma.conversation.create({
        data: {
          kind: ConversationKind.ROOMMATE,
          pairKey,
          buyerId,
          listerId,
        },
        select: { id: true },
      });
      return created.id;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const again = await this.prisma.conversation.findUnique({
          where: { pairKey },
          select: { id: true },
        });
        if (again) {
          return again.id;
        }
      }
      throw error;
    }
  }

  private async hasReport(
    viewerId: string | null,
    profileId: string,
  ): Promise<boolean> {
    if (!viewerId) {
      return false;
    }
    const report = await this.prisma.roommateReport.findUnique({
      where: { profileId_reporterId: { profileId, reporterId: viewerId } },
      select: { id: true },
    });
    return report != null;
  }

  private isVisible(
    profile: ProfileRecord,
    viewerId: string | null,
    viewerRole: RoommateRole | null,
    reported: boolean,
  ): boolean {
    if (profile.status !== RoommateProfileStatus.LIVE) {
      return false;
    }
    if (profile.user.accountStatus !== AccountStatus.ACTIVE) {
      return false;
    }
    if (viewerId != null && profile.userId === viewerId) {
      return false;
    }
    if (reported) {
      return false;
    }
    if (viewerRole != null && profile.role === viewerRole) {
      return false;
    }
    return true;
  }

  private toCard(profile: ProfileRecord): RoommateCardDto {
    return {
      userId: profile.userId,
      name: profile.user.name,
      profileImageUrl: profile.user.profileImageUrl,
      verificationStatus: profile.user.verificationStatus,
      role: profile.role,
      area: profile.area,
      radiusKm: profile.radiusKm,
      monthlyAmount: this.money(profile.monthlyAmount),
      moveInMonth: formatMoveInMonth(profile.moveInMonth),
      bio: profile.bio,
      listing: this.liveListing(profile),
    };
  }

  private toMine(profile: ProfileRecord): MyRoommateProfileDto {
    const listing = profile.listing;
    const listingLive =
      listing != null &&
      listing.status === ListingStatus.APPROVED &&
      listing.userId === profile.userId;
    return {
      role: profile.role,
      area: profile.area,
      radiusKm: profile.radiusKm,
      monthlyAmount: this.money(profile.monthlyAmount),
      moveInMonth: formatMoveInMonth(profile.moveInMonth),
      bio: profile.bio,
      listingId: profile.listingId,
      listingTitle: listing?.title ?? null,
      listingCity: listing?.property.city ?? null,
      listingLive,
      status: profile.status,
      publishedAt: profile.publishedAt,
    };
  }

  private liveListing(profile: ProfileRecord): RoommateListingLinkDto | null {
    const listing = profile.listing;
    if (
      !listing ||
      listing.status !== ListingStatus.APPROVED ||
      listing.userId !== profile.userId
    ) {
      return null;
    }
    return {
      id: listing.id,
      title: listing.title,
      city: listing.property.city,
    };
  }

  private toAdminReport(
    profile: Prisma.RoommateProfileGetPayload<{
      include: { user: true; reports: { include: { reporter: true } } };
    }>,
  ): AdminRoommateReportDto {
    return {
      userId: profile.userId,
      name: profile.user.name,
      profileImageUrl: profile.user.profileImageUrl,
      role: profile.role,
      area: profile.area,
      status: profile.status,
      openReportCount: profile.reports.filter((report) => !report.dismissedAt)
        .length,
      reports: profile.reports.map((report) => ({
        reporterId: report.reporterId,
        reporterName: report.reporter.name,
        reason: report.reason,
        createdAt: report.createdAt,
        dismissedAt: report.dismissedAt,
      })),
    };
  }

  private money(value: Prisma.Decimal | number): number {
    return typeof value === 'number' ? value : value.toNumber();
  }

  private decodeCursor(
    cursor: string | undefined,
  ): { publishedAt: Date; id: string } | null {
    if (!cursor) {
      return null;
    }
    const splitAt = cursor.lastIndexOf('|');
    if (splitAt <= 0) {
      throw new BadRequestException('Invalid cursor');
    }
    const publishedAt = new Date(cursor.slice(0, splitAt));
    const id = cursor.slice(splitAt + 1);
    if (Number.isNaN(publishedAt.getTime()) || !id) {
      throw new BadRequestException('Invalid cursor');
    }
    return { publishedAt, id };
  }
}
