import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { OptionalJwtAuthGuard } from '../common/guards/optional-jwt-auth.guard.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { CreateListingDto } from './dto/create-listing.dto.js';
import { ListingDetailDto } from './dto/listing-detail.dto.js';
import { ListingMapQueryDto } from './dto/listing-map-query.dto.js';
import { MapListingPinDto } from './dto/map-listing-pin.dto.js';
import { OwnerListingDto } from './dto/owner-listing.dto.js';
import { OwnerListingsQueryDto } from './dto/owner-listings-query.dto.js';
import { PresenceAttestationDto } from './dto/presence-attestation.dto.js';
import { UpdateListingDto } from './dto/update-listing.dto.js';
import { ListingsService } from './listings.service.js';

@ApiTags('listings')
@Controller('listings')
export class ListingsController {
  constructor(private readonly listingsService: ListingsService) {}

  @Public()
  @Get('map')
  @ApiOperation({
    summary:
      'Approved listings inside a radius, or inside map bounds when no radius is sent',
  })
  @ApiOkResponse({ type: [MapListingPinDto] })
  findMapPins(@Query() query: ListingMapQueryDto): Promise<MapListingPinDto[]> {
    return this.listingsService.findMapPins(query);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listings owned by the current user' })
  @ApiOkResponse({ type: [OwnerListingDto] })
  findMine(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: OwnerListingsQueryDto,
  ): Promise<OwnerListingDto[]> {
    return this.listingsService.findMine(user.id, query.status);
  }

  @Get('me/:id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Owner listing detail of any status' })
  @ApiOkResponse({ type: ListingDetailDto })
  findMineById(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<ListingDetailDto> {
    return this.listingsService.findMineById(user.id, id);
  }

  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a draft listing with its property' })
  @ApiCreatedResponse({ type: ListingDetailDto })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateListingDto,
  ): Promise<ListingDetailDto> {
    return this.listingsService.create(user.id, dto);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a draft or changes-requested listing' })
  @ApiOkResponse({ type: ListingDetailDto })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateListingDto,
  ): Promise<ListingDetailDto> {
    return this.listingsService.update(user.id, id, dto);
  }

  @Post(':id/submit')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit a draft listing for review' })
  @ApiOkResponse({ type: ListingDetailDto })
  submit(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() presence: PresenceAttestationDto,
  ): Promise<ListingDetailDto> {
    return this.listingsService.submit(user.id, id, presence);
  }

  @Public()
  @UseGuards(OptionalJwtAuthGuard)
  @Get(':id')
  @ApiOperation({ summary: 'Approved listing detail' })
  @ApiOkResponse({ type: ListingDetailDto })
  findOne(
    @CurrentUser() user: AuthenticatedUser | undefined,
    @Param('id') id: string,
  ): Promise<ListingDetailDto> {
    return this.listingsService.findApprovedById(id, user?.id ?? null);
  }
}
