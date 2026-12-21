import { ContractStatus } from 'src/contracts/entities/contract.entity'
import { SortOrder } from '../enums/sort-order.enum'

export type SortValue = string | number | Date | null | undefined

export type SortAccessors<T, K extends string> = Record<K, (row: T) => SortValue>

const DAY_MS = 24 * 60 * 60 * 1000

const toComparable = (value: SortValue): string | number | null => {
  if (value === null || value === undefined) {
    return null
  }
  return value instanceof Date ? value.getTime() : value
}

// Порожні значення завжди внизу, незалежно від напрямку
const compareValues = (a: SortValue, b: SortValue, order: SortOrder): number => {
  const va = toComparable(a)
  const vb = toComparable(b)

  if (va === null || vb === null) {
    return va === vb ? 0 : va === null ? 1 : -1
  }

  const diff = typeof va === 'string' && typeof vb === 'string' ? va.localeCompare(vb, 'uk') : Number(va) - Number(vb)
  return order === SortOrder.ASC ? diff : -diff
}

// Дефолтний порядок таблиць: активні зверху, далі від нових до старих
export const activeFirstThenNewest =
  <T>(getStatus: (row: T) => ContractStatus | undefined, getDate: (row: T) => SortValue) =>
  (a: T, b: T): number => {
    const statusDiff = Number(getStatus(b) === ContractStatus.ACTIVE) - Number(getStatus(a) === ContractStatus.ACTIVE)
    return statusDiff || compareValues(getDate(a), getDate(b), SortOrder.DESC)
  }

export const sortRows = <T, K extends string>(
  rows: T[],
  accessors: SortAccessors<T, K>,
  sortBy: K | undefined,
  order: SortOrder = SortOrder.DESC,
  defaultComparator: (a: T, b: T) => number
): T[] => {
  const accessor = sortBy ? accessors[sortBy] : undefined
  // Однакові значення — у дефолтному порядку, щоб сторінки були стабільні
  return [...rows].sort(
    (a, b) => (accessor ? compareValues(accessor(a), accessor(b), order) : 0) || defaultComparator(a, b)
  )
}

export const paginateRows = <T>(rows: T[], page: number, limit: number): T[] =>
  rows.slice((page - 1) * limit, page * limit)

// Тривалість у днях для сортування: відкритий період рахується до сьогодні
export const durationDays = (start: Date | null | undefined, end: Date | null | undefined): number | null => {
  if (!start) {
    return null
  }
  return Math.round(((end ?? new Date()).getTime() - new Date(start).getTime()) / DAY_MS)
}
