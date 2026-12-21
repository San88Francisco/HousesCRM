import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsIn, IsOptional } from 'class-validator'
import { TableQueryDto } from 'src/common/dto/table-query.dto'

export const CONTRACT_LIST_SORT_BY_FIELDS = [
  'renter',
  'house',
  'commencement',
  'termination',
  'duration',
  'monthlyPayment',
  'status',
] as const

export type ContractListSortBy = (typeof CONTRACT_LIST_SORT_BY_FIELDS)[number]

export class ContractListQueryDto extends TableQueryDto {
  @ApiPropertyOptional({
    enum: CONTRACT_LIST_SORT_BY_FIELDS,
    description: 'Без значення — активні зверху, далі від нових',
  })
  @IsOptional()
  @IsIn(CONTRACT_LIST_SORT_BY_FIELDS)
  sortBy?: ContractListSortBy
}
