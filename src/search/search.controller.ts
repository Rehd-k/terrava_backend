import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { OptionalJwtAuthGuard } from '../common/guards/optional-jwt-auth.guard.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { MapListingPinDto } from '../listings/dto/map-listing-pin.dto.js';
import { SearchQueryDto } from './dto/search-query.dto.js';
import { SearchService } from './search.service.js';

@ApiTags('search')
@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Public()
  @UseGuards(OptionalJwtAuthGuard)
  @Get()
  @ApiOperation({ summary: 'Search approved listings by text and filters' })
  @ApiOkResponse({ type: [MapListingPinDto] })
  search(
    @CurrentUser() user: AuthenticatedUser | undefined,
    @Query() query: SearchQueryDto,
  ): Promise<MapListingPinDto[]> {
    return this.searchService.search(query, user?.id ?? null);
  }
}
