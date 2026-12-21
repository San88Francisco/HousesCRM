import { ContractStatus } from 'src/contracts/entities/contract.entity'
import { SortOrder } from '../enums/sort-order.enum'
import { activeFirstThenNewest, paginateRows, sortRows } from './table-sort.util'

type Row = { name: string; status: ContractStatus; date: Date; income: number | null }

const row = (name: string, status: ContractStatus, date: string, income: number | null): Row => ({
  name,
  status,
  date: new Date(date),
  income,
})

const rows = [
  row('Вітя', ContractStatus.INACTIVE, '2021-01-02', 14000),
  row('Іван', ContractStatus.ACTIVE, '2026-12-18', null),
  row('Роман', ContractStatus.INACTIVE, '2026-05-01', 68000),
  row('Мар’яна', ContractStatus.ACTIVE, '2025-10-31', 114000),
]

const accessors = { name: (r: Row) => r.name, income: (r: Row) => r.income }
const byDefault = activeFirstThenNewest<Row>(
  (r) => r.status,
  (r) => r.date
)
const names = (list: Row[]): string[] => list.map((r) => r.name)

describe('sortRows', () => {
  it('без sortBy — активні зверху, далі від нових', () => {
    expect(names(sortRows(rows, accessors, undefined, SortOrder.DESC, byDefault))).toEqual([
      'Іван',
      'Мар’яна',
      'Роман',
      'Вітя',
    ])
  })

  it('порожні значення внизу в обох напрямках', () => {
    expect(names(sortRows(rows, accessors, 'income', SortOrder.ASC, byDefault)).at(-1)).toBe('Іван')
    expect(names(sortRows(rows, accessors, 'income', SortOrder.DESC, byDefault)).at(-1)).toBe('Іван')
  })

  it('рядки сортуються за українським алфавітом', () => {
    expect(names(sortRows(rows, accessors, 'name', SortOrder.ASC, byDefault))).toEqual([
      'Вітя',
      'Іван',
      'Мар’яна',
      'Роман',
    ])
  })

  it('пагінація після сортування по всіх рядках', () => {
    expect(names(paginateRows(sortRows(rows, accessors, 'income', SortOrder.DESC, byDefault), 2, 2))).toEqual([
      'Вітя',
      'Іван',
    ])
  })
})
