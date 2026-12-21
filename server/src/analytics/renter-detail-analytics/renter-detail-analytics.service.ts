import { Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { plainToInstance } from 'class-transformer'
import { QUERY_DEFAULTS } from 'src/common/constants/query.constant'
import {
  activeFirstThenNewest,
  durationDays,
  paginateRows,
  SortAccessors,
  sortRows,
} from 'src/common/utils/table-sort.util'
import { Contract, ContractStatus } from 'src/contracts/entities/contract.entity'
import { RenterDto } from 'src/renters/dto/renter.dto'
import { Renter } from 'src/renters/entities/renter.entity'
import { Repository } from 'typeorm'
import { aggregateOccupancyReports } from '../helpers/aggregate-occupancy-reports.helper'
import { calculateRentalStats } from '../helpers/rental-stats.helper'
import { calculateContractRevenue } from '../helpers/revenue.helpers'
import { AllRenterAnalyticDto } from './dto/all-renter-analytic-response.dto'
import { ContractQueryDto, ContractSortBy } from './dto/contract-query.dto'
import { ContractWithRevenueResponseDto } from './dto/contract-with-revenue-response.dto'
import { ContractWithRevenueDto } from './dto/contract-with-revenue.dto'
const contractSortAccessors: SortAccessors<ContractWithRevenueDto, ContractSortBy> = {
  commencement: (c) => c.commencement,
  termination: (c) => c.termination,
  duration: (c) => durationDays(c.commencement, c.termination),
  monthlyPayment: (c) => c.monthlyPayment,
  totalRevenue: (c) => c.totalRevenue,
  status: (c) => c.status,
}

const contractDefaultOrder = activeFirstThenNewest<ContractWithRevenueDto>(
  (c) => c.status,
  (c) => c.commencement
)

@Injectable()
export class RenterDetailAnalyticsService {
  constructor(
    @InjectRepository(Contract)
    private readonly contractRepository: Repository<Contract>,
    @InjectRepository(Renter)
    private readonly renterRepository: Repository<Renter>
  ) {}

  async getAllRenterAnalytic(id: string, userId: string, dto?: ContractQueryDto): Promise<AllRenterAnalyticDto> {
    const [oneRenterReport, allContractsByRenterId, allContracts] = await Promise.all([
      this.getOneRenterReport(id, userId),
      this.getAllContractsByRenterId(id, userId, dto),
      this.contractRepository.find({ where: { renter: { id }, house: { userId } } }),
    ])

    const transformedData = {
      oneRenterReport,
      allContractsByRenterId,
      // По всіх договорах орендаря, а не по сторінці таблиці
      stats: calculateRentalStats(allContracts),
    }

    return plainToInstance(AllRenterAnalyticDto, transformedData, { excludeExtraneousValues: true })
  }

  async getOneRenterReport(id: string, userId: string): Promise<RenterDto> {
    const contractsByRenterId = await this.contractRepository.find({
      where: { renter: { id }, house: { userId } },
      relations: { renter: true },
    })

    if (contractsByRenterId.length > 0) {
      const reports = aggregateOccupancyReports(contractsByRenterId)
      return plainToInstance(RenterDto, reports[0], { excludeExtraneousValues: true })
    }

    const renter = await this.renterRepository.findOne({ where: { id } })
    if (!renter || renter.createdByUserId !== userId) {
      throw new NotFoundException(`Renter with id ${id} not found`)
    }

    return plainToInstance(
      RenterDto,
      {
        id: renter.id,
        firstName: renter.firstName,
        lastName: renter.lastName,
        age: renter.age,
        occupied: renter.occupied,
        vacated: renter.vacated,
        totalIncome: 0,
        status: ContractStatus.INACTIVE,
      },
      { excludeExtraneousValues: true }
    )
  }

  async getAllContractsByRenterId(
    id: string,
    userId: string,
    dto?: ContractQueryDto
  ): Promise<ContractWithRevenueResponseDto> {
    const { page = QUERY_DEFAULTS.PAGE, limit = QUERY_DEFAULTS.LIMIT, order, sortBy } = dto ?? {}

    const contracts = await this.contractRepository.find({
      where: { renter: { id }, house: { userId } },
    })

    const rows = contracts.map<ContractWithRevenueDto>((contract) => ({
      ...contract,
      totalRevenue: calculateContractRevenue(contract),
    }))

    const sorted = sortRows(rows, contractSortAccessors, sortBy, order, contractDefaultOrder)

    return plainToInstance(
      ContractWithRevenueResponseDto,
      { data: paginateRows(sorted, page, limit), meta: { total: sorted.length, page, limit } },
      { excludeExtraneousValues: true }
    )
  }
}
