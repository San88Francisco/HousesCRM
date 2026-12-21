import { Expose } from 'class-transformer'

export class RentalStatsDto {
  @Expose()
  totalIncome: number

  @Expose()
  rentalDays: number

  @Expose()
  idleDays: number
}
