import { ApiPropertyOptional } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsEnum, IsInt, IsOptional, IsPositive, Max, Min } from 'class-validator'
import { QUERY_DEFAULTS } from '../constants/query.constant'
import { SortOrder } from '../enums/sort-order.enum'

// База для таблиць із сортуванням на сервері. Без sortBy — дефолтний порядок таблиці.
export class TableQueryDto {
  @ApiPropertyOptional({ enum: SortOrder, example: SortOrder.DESC })
  @IsOptional()
  @IsEnum(SortOrder)
  order?: SortOrder = QUERY_DEFAULTS.ORDER

  @ApiPropertyOptional({ example: QUERY_DEFAULTS.PAGE })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = QUERY_DEFAULTS.PAGE

  @ApiPropertyOptional({ example: QUERY_DEFAULTS.LIMIT })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  @Max(100)
  limit?: number = QUERY_DEFAULTS.LIMIT
}
