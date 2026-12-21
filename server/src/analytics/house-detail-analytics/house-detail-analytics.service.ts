import { ForbiddenException, Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { plainToInstance } from 'class-transformer'
import { QUERY_DEFAULTS } from 'src/common/constants/query.constant'
import { Contract } from 'src/contracts/entities/contract.entity'
import { HouseOccupancyQueryDto } from 'src/houses/dto/house-occupancy-query.dto'
import { HouseOccupancyReportResponseDto } from 'src/houses/dto/house-occupancy-report-response.dto'
import { House } from 'src/houses/entities/house.entity'
import { RenterDto } from 'src/renters/dto/renter.dto'
import { renterDefaultOrder, renterSortAccessors } from 'src/renters/renter-sort'
import { paginateRows, sortRows } from 'src/common/utils/table-sort.util'
import { Repository } from 'typeorm'
import { RentalStatsDto } from '../dto/rental-stats.dto'
import { aggregateOccupancyReports } from '../helpers/aggregate-occupancy-reports.helper'
import { calculateRentalStats } from '../helpers/rental-stats.helper'

@Injectable()
export class HouseDetailAnalyticsService {
  constructor(
    @InjectRepository(Contract)
    private readonly contractsRepository: Repository<Contract>,
    @InjectRepository(House)
    private readonly houseRepository: Repository<House>
  ) {}

  // По всіх договорах будинку, а не по сторінці таблиці
  async getHouseRentalStats(id: string, userId: string): Promise<RentalStatsDto> {
    await this.verifyHouseOwnership(id, userId)
    const contracts = await this.contractsRepository.find({ where: { house: { id } } })
    return plainToInstance(RentalStatsDto, calculateRentalStats(contracts), { excludeExtraneousValues: true })
  }

  async getHouseOccupancyReport(id: string): Promise<RenterDto[]> {
    return this.buildHouseOccupancyReport(id)
  }

  async getHouseOccupancyReportList(
    id: string,
    dto: HouseOccupancyQueryDto,
    userId: string
  ): Promise<HouseOccupancyReportResponseDto> {
    await this.verifyHouseOwnership(id, userId)

    const { page = QUERY_DEFAULTS.PAGE, limit = QUERY_DEFAULTS.LIMIT, order, sortBy } = dto

    const contracts = await this.contractsRepository.find({
      where: { house: { id } },
      relations: { renter: true },
    })

    const sorted = sortRows(
      aggregateOccupancyReports(contracts),
      renterSortAccessors,
      sortBy,
      order,
      renterDefaultOrder
    )

    return plainToInstance(
      HouseOccupancyReportResponseDto,
      {
        data: plainToInstance(RenterDto, paginateRows(sorted, page, limit), { excludeExtraneousValues: true }),
        meta: { total: sorted.length, page, limit },
      },
      { excludeExtraneousValues: true }
    )
  }

  private async buildHouseOccupancyReport(id: string): Promise<RenterDto[]> {
    const contractsByHouseId = await this.contractsRepository.find({
      where: { house: { id } },
      relations: { renter: true },
    })

    return plainToInstance(RenterDto, aggregateOccupancyReports(contractsByHouseId), {
      excludeExtraneousValues: true,
    })
  }

  private async verifyHouseOwnership(houseId: string, userId: string): Promise<void> {
    const house = await this.houseRepository.findOne({
      where: { id: houseId, userId },
    })

    if (!house) {
      throw new ForbiddenException('You do not have access to this house')
    }
  }
}
