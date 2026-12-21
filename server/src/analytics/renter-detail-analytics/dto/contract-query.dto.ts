import { ApiPropertyOptional } from '@nestjs/swagger'
import { IsIn, IsOptional } from 'class-validator'
import { TableQueryDto } from 'src/common/dto/table-query.dto'

export const CONTRACT_SORT_BY_FIELDS = [
  'commencement',
  'termination',
  'duration',
  'monthlyPayment',
  'totalRevenue',
  'status',
] as const

export type ContractSortBy = (typeof CONTRACT_SORT_BY_FIELDS)[number]

export class ContractQueryDto extends TableQueryDto {
  @ApiPropertyOptional({ enum: CONTRACT_SORT_BY_FIELDS, description: 'Без значення — активні зверху, далі від нових' })
  @IsOptional()
  @IsIn(CONTRACT_SORT_BY_FIELDS)
  sortBy?: ContractSortBy
}
