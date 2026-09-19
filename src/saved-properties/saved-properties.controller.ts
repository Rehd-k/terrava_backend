import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { SaveListingDto } from './dto/save-listing.dto.js';
import { SavedListingDto } from './dto/saved-listing.dto.js';
import { SavedStatusDto } from './dto/saved-status.dto.js';
import { SavedPropertiesService } from './saved-properties.service.js';

@ApiTags('saved-properties')
@ApiBearerAuth()
@Controller('saved-properties')
export class SavedPropertiesController {
  constructor(
    private readonly savedPropertiesService: SavedPropertiesService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Saved listings for the current user' })
  @ApiOkResponse({ type: [SavedListingDto] })
  list(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<SavedListingDto[]> {
    return this.savedPropertiesService.list(user.id);
  }

  @Post()
  @ApiOperation({ summary: 'Save an approved listing' })
  @ApiCreatedResponse({ type: SavedListingDto })
  save(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SaveListingDto,
  ): Promise<SavedListingDto> {
    return this.savedPropertiesService.save(user.id, dto.listingId);
  }

  @Get(':listingId')
  @ApiOperation({ summary: 'Whether the current user saved this listing' })
  @ApiOkResponse({ type: SavedStatusDto })
  async status(
    @CurrentUser() user: AuthenticatedUser,
    @Param('listingId') listingId: string,
  ): Promise<SavedStatusDto> {
    return {
      saved: await this.savedPropertiesService.isSaved(user.id, listingId),
    };
  }

  @Delete(':listingId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Remove a listing from saved' })
  @ApiNoContentResponse()
  unsave(
    @CurrentUser() user: AuthenticatedUser,
    @Param('listingId') listingId: string,
  ): Promise<void> {
    return this.savedPropertiesService.unsave(user.id, listingId);
  }
}
