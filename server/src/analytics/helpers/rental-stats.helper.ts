import type { Contract } from 'src/contracts/entities/contract.entity'
import { calculateContractRevenue } from './revenue.helpers'

const DAY_MS = 24 * 60 * 60 * 1000

export type RentalStats = {
  totalIncome: number
  rentalDays: number
  idleDays: number
}

const toDays = (ms: number): number => Math.round(ms / DAY_MS)

// Час здачі — об'єднання періодів договорів (перекриття не рахуються двічі).
// Простій — проміжки між ними від першого заселення до сьогодні, включно з поточним простоєм.
export const calculateRentalStats = (contracts: Contract[], now: Date = new Date()): RentalStats => {
  const intervals = contracts
    // Дата завершення — останній день оренди, тому період триває до наступного дня
    .map((c) => ({
      start: new Date(c.commencement),
      end: c.termination ? new Date(new Date(c.termination).getTime() + DAY_MS) : now,
    }))
    .filter(({ start, end }) => end > start && start < now)
    .map(({ start, end }) => ({ start, end: end > now ? now : end }))
    .sort((a, b) => a.start.getTime() - b.start.getTime())

  let rentalMs = 0
  let idleMs = 0
  let current: { start: Date; end: Date } | null = null

  for (const interval of intervals) {
    if (!current) {
      current = { ...interval }
      continue
    }
    if (interval.start <= current.end) {
      if (interval.end > current.end) {
        current.end = interval.end
      }
      continue
    }
    rentalMs += current.end.getTime() - current.start.getTime()
    idleMs += interval.start.getTime() - current.end.getTime()
    current = { ...interval }
  }

  if (current) {
    rentalMs += current.end.getTime() - current.start.getTime()
    idleMs += Math.max(0, now.getTime() - current.end.getTime())
  }

  return {
    totalIncome: contracts.reduce((sum, c) => sum + calculateContractRevenue(c), 0),
    rentalDays: toDays(rentalMs),
    idleDays: toDays(idleMs),
  }
}
