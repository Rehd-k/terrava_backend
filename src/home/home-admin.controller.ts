import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator.js';
import { UserRole } from '../generated/client.js';
import {
  AdminAgentDto,
  AdminHeroSlideDto,
  AdminPopularSearchDto,
  AdminPromoCardDto,
  AdminStoryDto,
  CreateHeroSlideDto,
  CreatePopularSearchDto,
  CreatePromoCardDto,
  CreateStoryDto,
  NewsletterSubscriberDto,
  ReorderDto,
  UpdateFeaturedAgentDto,
  UpdateHeroSlideDto,
  UpdatePopularSearchDto,
  UpdatePromoCardDto,
  UpdateStoryDto,
} from './dto/home.dto.js';
import { HomeService } from './home.service.js';

@ApiTags('admin')
@ApiBearerAuth()
@Roles(UserRole.ADMIN)
@Controller('admin/home')
export class HomeAdminController {
  constructor(private readonly home: HomeService) {}

  @Get('slides')
  @ApiOperation({ summary: 'List hero slides' })
  @ApiOkResponse({ type: [AdminHeroSlideDto] })
  slides() {
    return this.home.listSlides();
  }

  @Post('slides')
  @ApiOperation({ summary: 'Create a hero slide' })
  @ApiCreatedResponse({ type: AdminHeroSlideDto })
  createSlide(@Body() dto: CreateHeroSlideDto) {
    return this.home.createSlide(dto);
  }

  @Patch('slides/:id')
  @ApiOperation({ summary: 'Update a hero slide' })
  @ApiOkResponse({ type: AdminHeroSlideDto })
  updateSlide(@Param('id') id: string, @Body() dto: UpdateHeroSlideDto) {
    return this.home.updateSlide(id, dto);
  }

  @Post('slides/reorder')
  @ApiOperation({ summary: 'Reorder hero slides' })
  @ApiOkResponse({ type: [AdminHeroSlideDto] })
  reorderSlides(@Body() dto: ReorderDto) {
    return this.home.reorderSlides(dto.ids);
  }

  @Get('promos')
  @ApiOperation({ summary: 'List promo cards' })
  @ApiOkResponse({ type: [AdminPromoCardDto] })
  promos() {
    return this.home.listPromos();
  }

  @Post('promos')
  @ApiOperation({ summary: 'Create a promo card' })
  @ApiCreatedResponse({ type: AdminPromoCardDto })
  createPromo(@Body() dto: CreatePromoCardDto) {
    return this.home.createPromo(dto);
  }

  @Patch('promos/:id')
  @ApiOperation({ summary: 'Update a promo card' })
  @ApiOkResponse({ type: AdminPromoCardDto })
  updatePromo(@Param('id') id: string, @Body() dto: UpdatePromoCardDto) {
    return this.home.updatePromo(id, dto);
  }

  @Post('promos/reorder')
  @ApiOperation({ summary: 'Reorder promo cards' })
  @ApiOkResponse({ type: [AdminPromoCardDto] })
  reorderPromos(@Body() dto: ReorderDto) {
    return this.home.reorderPromos(dto.ids);
  }

  @Get('stories')
  @ApiOperation({ summary: 'List stories' })
  @ApiOkResponse({ type: [AdminStoryDto] })
  stories() {
    return this.home.listStories();
  }

  @Post('stories')
  @ApiOperation({ summary: 'Create a story' })
  @ApiCreatedResponse({ type: AdminStoryDto })
  createStory(@Body() dto: CreateStoryDto) {
    return this.home.createStory(dto);
  }

  @Patch('stories/:id')
  @ApiOperation({ summary: 'Update a story' })
  @ApiOkResponse({ type: AdminStoryDto })
  updateStory(@Param('id') id: string, @Body() dto: UpdateStoryDto) {
    return this.home.updateStory(id, dto);
  }

  @Post('stories/reorder')
  @ApiOperation({ summary: 'Reorder stories' })
  @ApiOkResponse({ type: [AdminStoryDto] })
  reorderStories(@Body() dto: ReorderDto) {
    return this.home.reorderStories(dto.ids);
  }

  @Get('searches')
  @ApiOperation({ summary: 'List admin popular searches' })
  @ApiOkResponse({ type: [AdminPopularSearchDto] })
  searches() {
    return this.home.listPopularTerms();
  }

  @Post('searches')
  @ApiOperation({ summary: 'Create a popular search' })
  @ApiCreatedResponse({ type: AdminPopularSearchDto })
  createSearch(@Body() dto: CreatePopularSearchDto) {
    return this.home.createPopularTerm(dto);
  }

  @Patch('searches/:id')
  @ApiOperation({ summary: 'Update a popular search' })
  @ApiOkResponse({ type: AdminPopularSearchDto })
  updateSearch(@Param('id') id: string, @Body() dto: UpdatePopularSearchDto) {
    return this.home.updatePopularTerm(id, dto);
  }

  @Post('searches/reorder')
  @ApiOperation({ summary: 'Reorder popular searches' })
  @ApiOkResponse({ type: [AdminPopularSearchDto] })
  reorderSearches(@Body() dto: ReorderDto) {
    return this.home.reorderPopularTerms(dto.ids);
  }

  @Get('agents')
  @ApiOperation({ summary: 'List agents for the home carousel' })
  @ApiOkResponse({ type: [AdminAgentDto] })
  agents() {
    return this.home.listAgents();
  }

  @Patch('agents/:id')
  @ApiOperation({ summary: 'Feature or reorder an agent' })
  @ApiOkResponse({ type: AdminAgentDto })
  updateAgent(@Param('id') id: string, @Body() dto: UpdateFeaturedAgentDto) {
    return this.home.updateAgent(id, dto);
  }

  @Post('agents/reorder')
  @ApiOperation({ summary: 'Feature agents in this order' })
  @ApiOkResponse({ type: [AdminAgentDto] })
  reorderAgents(@Body() dto: ReorderDto) {
    return this.home.reorderAgents(dto.ids);
  }

  @Get('subscribers')
  @ApiOperation({ summary: 'Newsletter subscribers' })
  @ApiOkResponse({ type: [NewsletterSubscriberDto] })
  subscribers() {
    return this.home.listSubscribers();
  }
}
