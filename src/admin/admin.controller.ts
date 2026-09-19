import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { UserRole } from '../generated/client.js';
import { ListingDetailDto } from '../listings/dto/listing-detail.dto.js';
import { AdminService } from './admin.service.js';
import { AdminListingsQueryDto } from './dto/admin-listings-query.dto.js';
import { AdminStatsDto } from './dto/admin-stats.dto.js';
import { AdminUserDetailDto } from './dto/admin-user-detail.dto.js';
import { AdminUsersQueryDto } from './dto/admin-users-query.dto.js';
import { PaginatedAdminListingsDto } from './dto/paginated-listings.dto.js';
import { PaginatedUsersDto } from './dto/paginated-users.dto.js';
import { ReviewNoteDto } from './dto/review-note.dto.js';

@ApiTags('admin')
@ApiBearerAuth()
@Roles(UserRole.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Admin dashboard counts' })
  @ApiOkResponse({ type: AdminStatsDto })
  stats(): Promise<AdminStatsDto> {
    return this.adminService.stats();
  }

  @Get('users')
  @ApiOperation({ summary: 'Search and filter users' })
  @ApiOkResponse({ type: PaginatedUsersDto })
  listUsers(@Query() query: AdminUsersQueryDto): Promise<PaginatedUsersDto> {
    return this.adminService.listUsers(query);
  }

  @Get('users/:id')
  @ApiOperation({ summary: 'User detail with listing counts' })
  @ApiOkResponse({ type: AdminUserDetailDto })
  getUser(@Param('id') id: string): Promise<AdminUserDetailDto> {
    return this.adminService.getUser(id);
  }

  @Post('users/:id/verify')
  @ApiOperation({ summary: 'Mark a user as verified' })
  @ApiOkResponse({ type: AdminUserDetailDto })
  verifyUser(@Param('id') id: string): Promise<AdminUserDetailDto> {
    return this.adminService.verifyUser(id);
  }

  @Post('users/:id/reject-verification')
  @ApiOperation({ summary: 'Reject user verification' })
  @ApiOkResponse({ type: AdminUserDetailDto })
  rejectVerification(@Param('id') id: string): Promise<AdminUserDetailDto> {
    return this.adminService.rejectVerification(id);
  }

  @Post('users/:id/suspend')
  @ApiOperation({ summary: 'Suspend a user account' })
  @ApiOkResponse({ type: AdminUserDetailDto })
  suspendUser(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<AdminUserDetailDto> {
    return this.adminService.suspendUser(actor.id, id);
  }

  @Post('users/:id/activate')
  @ApiOperation({ summary: 'Reactivate a suspended user' })
  @ApiOkResponse({ type: AdminUserDetailDto })
  activateUser(@Param('id') id: string): Promise<AdminUserDetailDto> {
    return this.adminService.activateUser(id);
  }

  @Get('listings')
  @ApiOperation({
    summary: 'Listings awaiting review (or filtered by status)',
  })
  @ApiOkResponse({ type: PaginatedAdminListingsDto })
  listListings(
    @Query() query: AdminListingsQueryDto,
  ): Promise<PaginatedAdminListingsDto> {
    return this.adminService.listListings(query);
  }

  @Get('listings/:id')
  @ApiOperation({ summary: 'Listing detail of any status' })
  @ApiOkResponse({ type: ListingDetailDto })
  getListing(@Param('id') id: string): Promise<ListingDetailDto> {
    return this.adminService.getListing(id);
  }

  @Post('listings/:id/approve')
  @ApiOperation({ summary: 'Approve a pending listing' })
  @ApiOkResponse({ type: ListingDetailDto })
  approveListing(@Param('id') id: string): Promise<ListingDetailDto> {
    return this.adminService.approveListing(id);
  }

  @Post('listings/:id/reject')
  @ApiOperation({ summary: 'Reject a pending listing' })
  @ApiOkResponse({ type: ListingDetailDto })
  rejectListing(
    @Param('id') id: string,
    @Body() dto: ReviewNoteDto,
  ): Promise<ListingDetailDto> {
    return this.adminService.rejectListing(id, dto.note);
  }

  @Post('listings/:id/request-changes')
  @ApiOperation({ summary: 'Send a pending listing back for changes' })
  @ApiOkResponse({ type: ListingDetailDto })
  requestChanges(
    @Param('id') id: string,
    @Body() dto: ReviewNoteDto,
  ): Promise<ListingDetailDto> {
    return this.adminService.requestChanges(id, dto.note);
  }

  @Post('listings/:id/suspend')
  @ApiOperation({ summary: 'Take an approved or pending listing down' })
  @ApiOkResponse({ type: ListingDetailDto })
  suspendListing(@Param('id') id: string): Promise<ListingDetailDto> {
    return this.adminService.suspendListing(id);
  }
}
