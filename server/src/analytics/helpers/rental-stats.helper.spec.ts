import type { Contract } from 'src/contracts/entities/contract.entity'
import { calculateRentalStats } from './rental-stats.helper'

const d = (y: number, m: number, day: number): Date => new Date(y, m - 1, day)
const c = (commencement: Date, termination: Date | null, monthlyPayment = 1000): Contract =>
  ({ commencement, termination, monthlyPayment }) as Contract

const now = d(2026, 12, 21)

describe('calculateRentalStats', () => {
  it('перекриття договорів не рахується двічі', () => {
    const stats = calculateRentalStats(
      [c(d(2026, 1, 1), d(2026, 3, 1)), c(d(2026, 2, 1), d(2026, 4, 1))],
      d(2026, 4, 1)
    )
    expect(stats.rentalDays).toBe(90)
    expect(stats.idleDays).toBe(0)
  })

  it('проміжок між договорами і поточний простій — це простій (дата завершення включна)', () => {
    const stats = calculateRentalStats([c(d(2026, 1, 1), d(2026, 1, 11)), c(d(2026, 1, 21), d(2026, 12, 1))], now)
    // вільно 12.01–20.01 і 02.12–20.12
    expect(stats.idleDays).toBe(9 + 19)
  })

  it('відкритий договір рахується до сьогодні, майбутні — ні', () => {
    const stats = calculateRentalStats([c(d(2026, 12, 1), null), c(d(2027, 1, 1), null)], now)
    expect(stats.rentalDays).toBe(20)
    expect(stats.idleDays).toBe(0)
  })
})
