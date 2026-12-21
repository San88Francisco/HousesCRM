import { Test, type TestingModule } from '@nestjs/testing'
import { getRepositoryToken } from '@nestjs/typeorm'
import { Contract } from 'src/contracts/entities/contract.entity'
import { House } from 'src/houses/entities/house.entity'
import { Renter } from 'src/renters/entities/renter.entity'
import { SearchService } from './search.service'

// ─── repo builder ────────────────────────────────────────────────────────────

type FakeQb = {
  where: jest.Mock
  andWhere: jest.Mock
  innerJoin: jest.Mock
  innerJoinAndSelect: jest.Mock
  getMany: jest.Mock
}

type FakeRepo = { createQueryBuilder: jest.Mock }

function makeQb(results: object[]): FakeQb {
  return {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    innerJoin: jest.fn().mockReturnThis(),
    innerJoinAndSelect: jest.fn().mockReturnThis(),
    getMany: jest.fn().mockResolvedValue(results),
  }
}

function makeRepo(rows: object[] = []): FakeRepo {
  return {
    createQueryBuilder: jest.fn(() => makeQb(rows)),
  }
}

// ─── test suite ──────────────────────────────────────────────────────────────

describe('SearchService', () => {
  let service: SearchService
  let housesRepo: FakeRepo
  let contractsRepo: FakeRepo
  let rentersRepo: FakeRepo

  beforeEach(async () => {
    housesRepo = makeRepo()
    contractsRepo = makeRepo()
    rentersRepo = makeRepo()

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SearchService,
        { provide: getRepositoryToken(House), useValue: housesRepo },
        { provide: getRepositoryToken(Contract), useValue: contractsRepo },
        { provide: getRepositoryToken(Renter), useValue: rentersRepo },
      ],
    }).compile()

    service = module.get(SearchService)
  })

  // ── empty / blank term ────────────────────────────────────────────────────

  describe('empty term', () => {
    it('returns empty result for undefined term without touching DB', async () => {
      const result = await service.search({ term: undefined as unknown as string }, 'user-1')

      expect(result).toMatchObject({ houses: [], renters: [], contracts: [] })
      expect(housesRepo.createQueryBuilder).not.toHaveBeenCalled()
    })

    it('returns empty result for whitespace-only term', async () => {
      const result = await service.search({ term: '   ' }, 'user-1')

      expect(result).toMatchObject({ houses: [], renters: [], contracts: [] })
      expect(housesRepo.createQueryBuilder).not.toHaveBeenCalled()
    })
  })

  // ── querying ──────────────────────────────────────────────────────────────

  describe('querying', () => {
    it('queries all three repositories', async () => {
      await service.search({ term: 'квартира' }, 'user-42')

      expect(housesRepo.createQueryBuilder).toHaveBeenCalledTimes(1)
      expect(contractsRepo.createQueryBuilder).toHaveBeenCalledTimes(1)
      expect(rentersRepo.createQueryBuilder).toHaveBeenCalledTimes(1)
    })

    it('repeats the query every time so edited data is never stale', async () => {
      await service.search({ term: 'квартира' }, 'user-1')
      await service.search({ term: 'квартира' }, 'user-1')

      expect(housesRepo.createQueryBuilder).toHaveBeenCalledTimes(2)
    })
  })

  // ── result structure ──────────────────────────────────────────────────────

  describe('result structure', () => {
    it('always contains houses, renters and contracts keys', async () => {
      const result = await service.search({ term: 'anything' }, 'user-1')

      expect(result).toHaveProperty('houses')
      expect(result).toHaveProperty('renters')
      expect(result).toHaveProperty('contracts')
    })
  })
})
