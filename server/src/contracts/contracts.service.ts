import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common'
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
import { House } from 'src/houses/entities/house.entity'
import { RentersService } from 'src/renters/renters.service'
import { EntityNotFoundError, Repository } from 'typeorm'
import { ContractListQueryDto, ContractListSortBy } from './dto/contract-list-query.dto'
import { ContractPdfFileDto } from './dto/contract-pdf-file.dto'
import { ContractResponseDto } from './dto/contract-response.dto'
import { ContractWithRelationsDto } from './dto/contract-with-relations.dto'
import { CreateContractDto } from './dto/create-contract.dto'
import { UpdateContractDto } from './dto/update-contract-dto'
import { Contract, ContractStatus } from './entities/contract.entity'

const contractListSortAccessors: SortAccessors<Contract, ContractListSortBy> = {
  renter: (c) => (c.renter ? `${c.renter.firstName} ${c.renter.lastName}` : null),
  house: (c) => c.house?.apartmentName,
  commencement: (c) => c.commencement,
  termination: (c) => c.termination,
  duration: (c) => durationDays(c.commencement, c.termination),
  monthlyPayment: (c) => c.monthlyPayment,
  status: (c) => c.status,
}

const contractListDefaultOrder = activeFirstThenNewest<Contract>(
  (c) => c.status,
  (c) => c.commencement
)

@Injectable()
export class ContractsService {
  constructor(
    @InjectRepository(Contract)
    private contractsRepository: Repository<Contract>,
    @InjectRepository(House)
    private houseRepository: Repository<House>,
    private rentersService: RentersService
  ) {}

  private async assertHouseOwnedByUser(houseId: string, userId: string): Promise<void> {
    const owned = await this.houseRepository.exist({ where: { id: houseId, userId } })
    if (!owned) {
      throw new NotFoundException('House not found')
    }
  }

  // Перевірка на вже злитих даних (при update з клієнта приходять лише змінені поля)
  private async assertContractConsistency(
    contract: Pick<Contract, 'commencement' | 'termination' | 'status'>,
    houseId: string,
    excludeContractId?: string
  ): Promise<void> {
    const { commencement, termination, status } = contract

    if (status === ContractStatus.INACTIVE && !termination) {
      throw new BadRequestException('Для неактивного договору потрібна дата завершення')
    }

    if (termination && termination < commencement) {
      throw new BadRequestException('Дата завершення не може бути раніше дати початку')
    }

    // Межі не включно: передача квартири в той самий день не є перекриттям
    const qb = this.contractsRepository
      .createQueryBuilder('c')
      .where('c.houseId = :houseId', { houseId })
      .andWhere('(c.termination IS NULL OR c.termination > :commencement)', { commencement })

    if (termination) {
      qb.andWhere('c.commencement < :termination', { termination })
    }
    if (excludeContractId) {
      qb.andWhere('c.id != :excludeContractId', { excludeContractId })
    }

    if (await qb.getExists()) {
      throw new ConflictException('Договір перекривається з іншим договором цього будинку')
    }
  }

  async findAll(dto: ContractListQueryDto, userId: string): Promise<ContractResponseDto> {
    const { page = QUERY_DEFAULTS.PAGE, limit = QUERY_DEFAULTS.LIMIT, order, sortBy } = dto

    const contracts = await this.contractsRepository.find({
      where: { house: { userId } },
      relations: { house: true, renter: true },
    })

    const sorted = sortRows(contracts, contractListSortAccessors, sortBy, order, contractListDefaultOrder)

    return plainToInstance(
      ContractResponseDto,
      {
        data: plainToInstance(ContractWithRelationsDto, paginateRows(sorted, page, limit), {
          excludeExtraneousValues: true,
        }),
        meta: { total: sorted.length, page, limit },
      },
      { excludeExtraneousValues: true }
    )
  }

  async findById(id: string, userId: string): Promise<ContractWithRelationsDto> {
    const contract = await this.contractsRepository.findOne({
      where: { id, house: { userId } },
      relations: { renter: true, house: true },
    })

    if (!contract) {
      throw new NotFoundException('Contract not found')
    }

    return plainToInstance(ContractWithRelationsDto, contract, {
      excludeExtraneousValues: true,
    })
  }

  async getPdfFileData(id: string, userId: string): Promise<ContractPdfFileDto> {
    const contract = await this.contractsRepository.findOne({
      where: { id, house: { userId } },
      relations: { renter: true, house: true },
    })

    if (!contract) {
      throw new NotFoundException('Contract not found')
    }

    return plainToInstance(
      ContractPdfFileDto,
      {
        renterFirstName: contract.renter?.firstName ?? '',
        renterLastName: contract.renter?.lastName ?? '',
        roomsCount: contract.house?.roomsCount ?? 0,
        totalArea: contract.house?.totalArea ?? 0,
        street: contract.house?.street ?? '',
        apartmentName: contract.house?.apartmentName ?? '',
        commencement: contract.commencement,
        monthlyPayment: contract.monthlyPayment,
      },
      {
        excludeExtraneousValues: true,
      }
    )
  }

  async create(dto: CreateContractDto, userId: string): Promise<ContractWithRelationsDto> {
    if (!dto.houseId) {
      throw new BadRequestException('houseId is required')
    }
    if (!dto.renterId) {
      throw new BadRequestException('renterId is required')
    }

    await this.assertHouseOwnedByUser(dto.houseId, userId)
    await this.assertContractConsistency(dto, dto.houseId)

    const contractToSave = this.contractsRepository.create({
      ...dto,
      house: { id: dto.houseId },
      renter: { id: dto.renterId },
    })

    const savedContract = await this.contractsRepository.save(contractToSave)

    if (dto.renterId) {
      await this.rentersService.updateRenterDates(dto.renterId)
    }

    const contractWithRelations = await this.findById(savedContract.id, userId)

    return plainToInstance(ContractWithRelationsDto, contractWithRelations, {
      excludeExtraneousValues: true,
    })
  }

  async update(dto: UpdateContractDto, id: string, userId: string): Promise<ContractWithRelationsDto> {
    const oldContract = await this.contractsRepository.findOne({
      where: { id },
      relations: { house: true },
    })

    if (!oldContract || oldContract.house.userId !== userId) {
      throw new NotFoundException('Contract not found')
    }

    const houseId = dto.houseId ?? oldContract.houseId
    if (houseId !== oldContract.houseId) {
      await this.assertHouseOwnedByUser(houseId, userId)
    }

    const contractToUpdate = await this.contractsRepository.preload({
      id,
      house: { id: houseId },
      renter: { id: dto.renterId ?? oldContract.renterId },
      ...dto,
    })

    if (!contractToUpdate) {
      throw new NotFoundException('Contract not found')
    }

    await this.assertContractConsistency(contractToUpdate, houseId, id)

    const savedContract = await this.contractsRepository.save(contractToUpdate)

    const newRenterId = dto.renterId || savedContract.renterId
    if (newRenterId) {
      await this.rentersService.updateRenterDates(newRenterId)
    }

    if (oldContract && oldContract.renterId && dto.renterId && oldContract.renterId !== dto.renterId) {
      await this.rentersService.updateRenterDates(oldContract.renterId)
    }

    const contractWithRelations = await this.findById(savedContract.id, userId)

    return plainToInstance(ContractWithRelationsDto, contractWithRelations, {
      excludeExtraneousValues: true,
    })
  }

  async remove(id: string, userId: string): Promise<void> {
    const contract = await this.contractsRepository.findOne({
      where: { id },
      relations: { house: true },
    })

    if (!contract || contract.house.userId !== userId) {
      throw new NotFoundException('Contract not found')
    }

    const res = await this.contractsRepository.delete(id)

    if (res.affected === 0) {
      throw new EntityNotFoundError(Contract, id)
    }

    if (contract?.renterId) {
      await this.rentersService.updateRenterDates(contract.renterId)
    }
  }
}
