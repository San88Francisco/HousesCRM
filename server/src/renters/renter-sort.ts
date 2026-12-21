import { activeFirstThenNewest, durationDays, SortAccessors } from 'src/common/utils/table-sort.util'
import { RenterDto } from './dto/renter.dto'
import { RenterSortBy } from './dto/renter-query.dto'

// Спільне для «Всі орендарі» та «Історія оренди» будинку
export const renterSortAccessors: SortAccessors<RenterDto, RenterSortBy> = {
  fullName: (r) => `${r.firstName} ${r.lastName}`,
  occupied: (r) => r.occupied,
  vacated: (r) => r.vacated,
  duration: (r) => durationDays(r.occupied, r.vacated),
  totalIncome: (r) => r.totalIncome,
  status: (r) => r.status,
  contractsCount: (r) => r.contractsCount,
}

export const renterDefaultOrder = activeFirstThenNewest<RenterDto>(
  (r) => r.status,
  (r) => r.occupied
)
