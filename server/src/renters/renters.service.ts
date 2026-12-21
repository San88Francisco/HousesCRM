import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { plainToInstance } from 'class-transformer'
import { getOccupancyPeriod } from 'src/analytics/helpers/occupancy-period.helper'
import { calculateContractRevenue } from 'src/analytics/helpers/revenue.helpers'
import { QUERY_DEFAULTS } from 'src/common/constants/query.constant'
import { paginateRows, sortRows } from 'src/common/utils/table-sort.util'
import { Contract, ContractStatus } from 'src/contracts/entities/contract.entity'
import { EntityNotFoundError, In, Repository } from 'typeorm'
import { CreateRenterDto } from './dto/create-renter.dto'
import { RenterQueryDto } from './dto/renter-query.dto'
import { RenterResponseDto } from './dto/renter-response.dto'
import { RenterWithContractDto } from './dto/renter-with-contracts.dto'
import { RenterDto } from './dto/renter.dto'
import { UpdateRenterDto } from './dto/update-renter.dto'
import { Renter } from './entities/renter.entity'
import { renterDefaultOrder, renterSortAccessors } from './renter-sort'

@Injectable()
export class RentersService {
  private readonly renterVisibilityWhere =
    '(r.created_by_user_id = :userId OR EXISTS (SELECT 1 FROM contract c INNER JOIN house h ON h.id = c."houseId" WHERE c."renterId" = r.id AND h."userId" = :userId))'

  constructor(
    @InjectRepository(Renter)
    private readonly rentersRepository: Repository<Renter>,
    @InjectRepository(Contract)
    private readonly contractsRepository: Repository<Contract>
  ) {}

  private async assertContractIdsOwnedByUser(contractIds: string[], userId: string): Promise<void> {
    const count = await this.contractsRepository.count({
      where: { id: In(contractIds), house: { userId } },
    })
    if (count !== contractIds.length) {
      throw new NotFoundException('One or more contracts not found')
    }
  }

  private async mapRenterToDtoWithUserContracts(renterId: string, userId: string): Promise<RenterWithContractDto> {
    const renter = await this.rentersRepository.findOne({
      where: { id: renterId },
      relations: { contracts: { house: true } },
    })
    if (!renter) {
      throw new NotFoundException('Renter not found')
    }
    renter.contracts = (renter.contracts ?? []).filter((c) => c.house?.userId === userId)
    return plainToInstance(RenterWithContractDto, renter, {
      excludeExtraneousValues: true,
    })
  }

  async findAll(dto: RenterQueryDto, userId: string): Promise<RenterResponseDto> {
    const { page = QUERY_DEFAULTS.PAGE, limit = QUERY_DEFAULTS.LIMIT, order, sortBy } = dto

    // Сортування по обчислюваних полях (дохід, статус, тривалість) — тому по всіх орендарях у пам'яті
    const renters = await this.rentersRepository
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.contracts', 'contracts')
      .leftJoinAndSelect('contracts.house', 'house')
      .where(this.renterVisibilityWhere, { userId })
      .getMany()

    const rows = renters.map<RenterDto>((renter) => {
      const contracts = (renter.contracts ?? []).filter((c) => c.house?.userId === userId)
      const { occupied, vacated } = getOccupancyPeriod(contracts)

      return {
        id: renter.id ?? '',
        firstName: renter.firstName ?? '',
        lastName: renter.lastName ?? '',
        age: renter.age ?? 25,
        occupied,
        vacated,
        totalIncome: contracts.reduce((sum, c) => sum + calculateContractRevenue(c), 0),
        status: contracts.some((c) => c.status === ContractStatus.ACTIVE)
          ? ContractStatus.ACTIVE
          : ContractStatus.INACTIVE,
        contractsCount: contracts.length,
      }
    })

    const sorted = sortRows(rows, renterSortAccessors, sortBy, order, renterDefaultOrder)

    return plainToInstance(
      RenterResponseDto,
      {
        data: plainToInstance(RenterDto, paginateRows(sorted, page, limit), { excludeExtraneousValues: true }),
        meta: { total: rows.length, page, limit },
      },
      { excludeExtraneousValues: true }
    )
  }

  async findById(id: string, userId: string): Promise<RenterWithContractDto> {
    const renter = await this.rentersRepository.findOne({
      where: { id },
      relations: { contracts: { house: true } },
    })
    if (!renter) {
      throw new NotFoundException('Renter not found')
    }

    const ownsViaContract = (renter.contracts ?? []).some((c) => c.house?.userId === userId)
    const isCreator = renter.createdByUserId === userId
    if (!ownsViaContract && !isCreator) {
      throw new NotFoundException('Renter not found')
    }

    renter.contracts = (renter.contracts ?? []).filter((c) => c.house?.userId === userId)

    return plainToInstance(RenterWithContractDto, renter, {
      excludeExtraneousValues: true,
    })
  }

  async create(dto: CreateRenterDto, userId: string): Promise<RenterWithContractDto> {
    if (dto.contractIds?.length) {
      await this.assertContractIdsOwnedByUser(dto.contractIds, userId)
    }

    const { contractIds, ...fields } = dto
    const renterToSave = this.rentersRepository.create({
      ...fields,
      createdByUserId: userId,
      contracts: contractIds?.map((cid) => ({ id: cid })),
    })

    const savedRenter = await this.rentersRepository.save(renterToSave)
    const persistedId = savedRenter.id
    if (!persistedId) {
      throw new Error('Renter id missing after save')
    }

    await this.updateRenterDates(persistedId)

    return this.mapRenterToDtoWithUserContracts(persistedId, userId)
  }

  async update(dto: UpdateRenterDto, id: string, userId: string): Promise<RenterWithContractDto> {
    await this.findById(id, userId)

    if (dto.contractIds?.length) {
      await this.assertContractIdsOwnedByUser(dto.contractIds, userId)
    }

    const { contractIds, ...renterFields } = dto
    const renterToUpdate = await this.rentersRepository.preload({
      id,
      ...renterFields,
      contracts: contractIds?.map((cid) => ({ id: cid })),
    })

    if (!renterToUpdate) {
      throw new NotFoundException('Renter not found')
    }

    const savedRenter = await this.rentersRepository.save(renterToUpdate)
    const persistedId = savedRenter.id
    if (!persistedId) {
      throw new Error('Renter id missing after save')
    }

    await this.updateRenterDates(persistedId)

    return this.mapRenterToDtoWithUserContracts(persistedId, userId)
  }

  async remove(id: string, userId: string): Promise<void> {
    const renter = await this.rentersRepository.findOne({ where: { id } })
    if (!renter) {
      throw new EntityNotFoundError(Renter, id)
    }

    const contracts = await this.contractsRepository.find({
      where: { renter: { id } },
      relations: { house: true },
    })

    if (contracts.some((c) => c.house.userId !== userId)) {
      throw new ForbiddenException('Cannot delete renter that is linked to another account')
    }

    const hasOwnContract = contracts.some((c) => c.house.userId === userId)
    const isCreator = renter.createdByUserId === userId
    if (!hasOwnContract && !isCreator) {
      throw new NotFoundException('Renter not found')
    }

    const res = await this.rentersRepository.delete(id)

    if (res.affected === 0) {
      throw new EntityNotFoundError(Renter, id)
    }
  }

  async updateRenterDates(renterId: string): Promise<void> {
    const renter = await this.rentersRepository.findOne({
      where: { id: renterId },
      relations: { contracts: true },
    })

    const { occupied, vacated } = getOccupancyPeriod(renter?.contracts ?? [])

    await this.rentersRepository.update(renterId, { occupied, vacated })
  }
}
