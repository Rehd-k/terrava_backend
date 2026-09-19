import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator.js';
import { MapListingPinDto } from '../listings/dto/map-listing-pin.dto.js';
import { SearchQueryDto } from './dto/search-query.dto.js';
import { SearchService } from './search.service.js';

@ApiTags('search')
@Controller('search')
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Search approved listings by text and filters' })
  @ApiOkResponse({ type: [MapListingPinDto] })
  search(@Query() query: SearchQueryDto): Promise<MapListingPinDto[]> {
    return this.searchService.search(query);
  }
}
