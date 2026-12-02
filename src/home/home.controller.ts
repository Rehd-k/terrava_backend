import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { OptionalJwtAuthGuard } from '../common/guards/optional-jwt-auth.guard.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import {
  AgentProfileDto,
  HomeFeedDto,
  NewsletterResultDto,
  SubscribeNewsletterDto,
} from './dto/home.dto.js';
import { HomeService } from './home.service.js';

@ApiTags('home')
@Controller('home')
export class HomeController {
  constructor(private readonly home: HomeService) {}

  @Public()
  @UseGuards(OptionalJwtAuthGuard)
  @Get()
  @ApiOperation({ summary: 'Home feed' })
  @ApiOkResponse({ type: HomeFeedDto })
  feed(
    @CurrentUser() user: AuthenticatedUser | undefined,
  ): Promise<HomeFeedDto> {
    return this.home.feed(user?.id ?? null);
  }

  @Public()
  @Post('newsletter')
  @ApiOperation({ summary: 'Subscribe an email to the newsletter' })
  @ApiOkResponse({ type: NewsletterResultDto })
  subscribe(@Body() dto: SubscribeNewsletterDto): Promise<NewsletterResultDto> {
    return this.home.subscribe(dto.email);
  }

  @Public()
  @Get('agents/:id')
  @ApiOperation({ summary: 'Public agent profile and approved listings' })
  @ApiOkResponse({ type: AgentProfileDto })
  agent(@Param('id') id: string): Promise<AgentProfileDto> {
    return this.home.agentProfile(id);
  }
}
