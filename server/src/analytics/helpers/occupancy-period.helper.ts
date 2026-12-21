import type { Contract } from 'src/contracts/entities/contract.entity'

export type OccupancyPeriod = {
  occupied: Date | null
  vacated: Date | null
}

// Період проживання за набором договорів: заселення — найраніший початок,
// виселення — найпізніше завершення, або null, якщо хоч один договір відкритий.
export const getOccupancyPeriod = (contracts: Pick<Contract, 'commencement' | 'termination'>[]): OccupancyPeriod => {
  let occupied: Date | null = null
  let vacated: Date | null = null
  let hasOpenContract = false

  for (const { commencement, termination } of contracts) {
    if (commencement && (!occupied || commencement < occupied)) {
      occupied = commencement
    }
    if (!termination) {
      hasOpenContract = true
    } else if (!vacated || termination > vacated) {
      vacated = termination
    }
  }

  return {
    occupied,
    vacated: contracts.length === 0 || hasOpenContract ? null : vacated,
  }
}
