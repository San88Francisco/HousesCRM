import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsIn, IsOptional } from 'class-validator'
import { TableQueryDto } from 'src/common/dto/table-query.dto'

export const RENTER_SORT_BY_FIELDS = [
  'fullName',
  'occupied',
  'vacated',
  'duration',
  'totalIncome',
  'status',
  'contractsCount',
] as const

export type RenterSortBy = (typeof RENTER_SORT_BY_FIELDS)[number]

export class RenterQueryDto extends TableQueryDto {
  @ApiPropertyOptional({ enum: RENTER_SORT_BY_FIELDS, description: 'Без значення — активні зверху, далі від нових' })
  @IsOptional()
  @IsIn(RENTER_SORT_BY_FIELDS)
  sortBy?: RenterSortBy
}
