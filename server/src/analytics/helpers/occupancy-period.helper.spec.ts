import { getOccupancyPeriod } from './occupancy-period.helper'

const d = (y: number, m: number, day: number): Date => new Date(y, m - 1, day)

describe('getOccupancyPeriod', () => {
  it('відкритий договір — виселення немає, навіть якщо інший договір завершився', () => {
    expect(
      getOccupancyPeriod([
        { commencement: d(2025, 10, 31), termination: d(2026, 10, 31) },
        { commencement: d(2026, 11, 1), termination: null },
      ])
    ).toEqual({ occupied: d(2025, 10, 31), vacated: null })
  })

  it('усі договори завершені — найраніший початок і найпізніше завершення', () => {
    expect(
      getOccupancyPeriod([
        { commencement: d(2024, 1, 1), termination: d(2024, 6, 1) },
        { commencement: d(2023, 1, 1), termination: d(2023, 12, 1) },
      ])
    ).toEqual({ occupied: d(2023, 1, 1), vacated: d(2024, 6, 1) })
  })

  it('без договорів — порожньо', () => {
    expect(getOccupancyPeriod([])).toEqual({ occupied: null, vacated: null })
  })
})
