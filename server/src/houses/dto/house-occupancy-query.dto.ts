import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsIn, IsOptional } from 'class-validator'
import { TableQueryDto } from 'src/common/dto/table-query.dto'

export const HOUSE_OCCUPANCY_SORT_BY_FIELDS = [
  'fullName',
  'occupied',
  'vacated',
  'duration',
  'totalIncome',
  'status',
] as const

export type HouseOccupancySortBy = (typeof HOUSE_OCCUPANCY_SORT_BY_FIELDS)[number]

export class HouseOccupancyQueryDto extends TableQueryDto {
  @ApiPropertyOptional({
    enum: HOUSE_OCCUPANCY_SORT_BY_FIELDS,
    description: 'Без значення — активні зверху, далі від нових',
  })
  @IsOptional()
  @IsIn(HOUSE_OCCUPANCY_SORT_BY_FIELDS)
  sortBy?: HouseOccupancySortBy
}
