import { ApiProperty } from '@nestjs/swagger';
import { AdminListingSummaryDto } from './admin-listing-summary.dto.js';

export class PaginatedAdminListingsDto {
  @ApiProperty({ type: [AdminListingSummaryDto] })
  items!: AdminListingSummaryDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;
}
