import { Contract } from 'src/contracts/entities/contract.entity'
import { House } from 'src/houses/entities/house.entity'
import {
  RevenueDistributionDto,
  RevenueDistributionItemDto,
} from '../houses-analytics/dto/revenue-distribution/revenue-distribution.dto'

const DAY_MS = 24 * 60 * 60 * 1000
// Залишок від цієї кількості днів рахується як повний місяць
const PARTIAL_MONTH_ROUND_UP_DAYS = 15

const toDateOnly = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate())

// Додає місяці з обрізанням дня до кінця місяця (31.01 + 1 міс. = 28/29.02)
const addMonthsClamped = (date: Date, months: number): Date => {
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1)
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  target.setDate(Math.min(date.getDate(), lastDay))
  return target
}

// Дата завершення включна: 02.01–31.05 = 5 міс. Неповний місяць округлюється до найближчого.
export const calculateMonthsBetween = (start: Date, end: Date): number => {
  const from = toDateOnly(new Date(start))
  const to = toDateOnly(new Date(end))
  to.setDate(to.getDate() + 1)

  if (to <= from) {
    return 0
  }

  let months = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth())
  if (addMonthsClamped(from, months) > to) {
    months--
  }

  const remainingDays = Math.round((to.getTime() - addMonthsClamped(from, months).getTime()) / DAY_MS)

  return months + (remainingDays >= PARTIAL_MONTH_ROUND_UP_DAYS ? 1 : 0)
}

export const calculateContractRevenue = (contract: Contract): number => {
  const end = contract.termination ?? new Date()
  const months = calculateMonthsBetween(contract.commencement, end)
  return months * contract.monthlyPayment
}

export const calculateHouseRevenue = (house: House): Omit<RevenueDistributionItemDto, 'percentage'> => {
  const apartmentTotalRevenue =
    house.contracts?.reduce((sum, contract) => {
      return sum + calculateContractRevenue(contract)
    }, 0) || 0

  return {
    id: house.id,
    apartmentName: house.apartmentName,
    apartmentTotalRevenue,
  }
}

export const calculateRevenuePercentages = (
  housesRevenue: Array<Omit<RevenueDistributionItemDto, 'percentage'>>
): RevenueDistributionDto => {
  const grandTotal = housesRevenue.reduce((sum, house) => sum + house.apartmentTotalRevenue, 0)

  const data = housesRevenue.map((house) => ({
    ...house,
    percentage: grandTotal > 0 ? +((house.apartmentTotalRevenue * 100) / grandTotal).toFixed(2) : 0,
  }))

  return { data, grandTotal }
}
