import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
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
import { Roles } from '../common/decorators/roles.decorator.js';
import { OptionalJwtAuthGuard } from '../common/guards/optional-jwt-auth.guard.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { UserRole } from '../generated/client.js';
import {
  AdminRoommateReportDto,
  MyRoommateProfileDto,
  MyRoommateResponseDto,
  PublishRoommateDto,
  ReportRoommateDto,
  RoommateListQueryDto,
  RoommatePageDto,
  RoommateProfileViewDto,
  RoommateSwipeResultDto,
  SwipeRoommateDto,
} from './dto/roommate.dto.js';
import { RoommatesService } from './roommates.service.js';

@ApiTags('roommates')
@Controller('roommates')
export class RoommatesController {
  constructor(private readonly roommates: RoommatesService) {}

  @Public()
  @UseGuards(OptionalJwtAuthGuard)
  @Get()
  @ApiOperation({ summary: 'Roommate profiles the viewer is allowed to see' })
  @ApiOkResponse({ type: RoommatePageDto })
  list(
    @CurrentUser() user: AuthenticatedUser | null,
    @Query() query: RoommateListQueryDto,
  ): Promise<RoommatePageDto> {
    return this.roommates.list(user?.id ?? null, query.cursor);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'The signed-in account’s roommate profile' })
  @ApiOkResponse({ type: MyRoommateResponseDto })
  mine(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MyRoommateResponseDto> {
    return this.roommates.getMine(user.id);
  }

  @Put('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Publish or update the signed-in roommate profile' })
  @ApiOkResponse({ type: MyRoommateProfileDto })
  publish(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: PublishRoommateDto,
  ): Promise<MyRoommateProfileDto> {
    return this.roommates.publish(user.id, dto);
  }

  @Post('me/takedown')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Hide the signed-in roommate profile' })
  @ApiOkResponse({ type: MyRoommateProfileDto })
  takeDown(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MyRoommateProfileDto> {
    return this.roommates.takeDown(user.id);
  }

  @Public()
  @UseGuards(OptionalJwtAuthGuard)
  @Get(':userId')
  @ApiOperation({ summary: 'A roommate profile, or an unavailable shell' })
  @ApiOkResponse({ type: RoommateProfileViewDto })
  getOne(
    @CurrentUser() user: AuthenticatedUser | null,
    @Param('userId') userId: string,
  ): Promise<RoommateProfileViewDto> {
    return this.roommates.getPublic(user?.id ?? null, userId);
  }

  @Post(':userId/swipe')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Like a roommate, or pass with an optional private reason',
  })
  @ApiCreatedResponse({ type: RoommateSwipeResultDto })
  swipe(
    @CurrentUser() user: AuthenticatedUser,
    @Param('userId') userId: string,
    @Body() dto: SwipeRoommateDto,
  ): Promise<RoommateSwipeResultDto> {
    return this.roommates.swipe(user.id, userId, dto);
  }

  @Post(':userId/report')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Report a roommate profile and hide it from you' })
  @ApiCreatedResponse({ description: 'Report stored' })
  async report(
    @CurrentUser() user: AuthenticatedUser,
    @Param('userId') userId: string,
    @Body() dto: ReportRoommateDto,
  ): Promise<{ ok: true }> {
    await this.roommates.report(user.id, userId, dto.reason);
    return { ok: true };
  }
}

@ApiTags('admin')
@ApiBearerAuth()
@Roles(UserRole.ADMIN)
@Controller('admin/roommates')
export class AdminRoommatesController {
  constructor(private readonly roommates: RoommatesService) {}

  @Get('reports')
  @ApiOperation({ summary: 'Roommate profiles with an open report' })
  @ApiOkResponse({ type: [AdminRoommateReportDto] })
  queue(): Promise<AdminRoommateReportDto[]> {
    return this.roommates.adminQueue();
  }

  @Get('reports/:userId')
  @ApiOperation({ summary: 'Reports filed against one roommate profile' })
  @ApiOkResponse({ type: AdminRoommateReportDto })
  detail(@Param('userId') userId: string): Promise<AdminRoommateReportDto> {
    return this.roommates.adminReport(userId);
  }

  @Post('reports/:userId/dismiss')
  @ApiOperation({ summary: 'Clear open reports and leave the profile up' })
  @ApiOkResponse({ type: AdminRoommateReportDto })
  dismiss(@Param('userId') userId: string): Promise<AdminRoommateReportDto> {
    return this.roommates.dismissReports(userId);
  }

  @Post('reports/:userId/takedown')
  @ApiOperation({ summary: 'Hide a reported roommate profile from everyone' })
  @ApiOkResponse({ type: AdminRoommateReportDto })
  takeDown(@Param('userId') userId: string): Promise<AdminRoommateReportDto> {
    return this.roommates.adminTakeDown(userId);
  }
}
