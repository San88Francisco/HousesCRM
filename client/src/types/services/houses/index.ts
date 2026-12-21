import { PaginationSortOrder } from '@/types/core/pagination';
import { HouseFormData } from '@/shared/validation/create-update-house';
import { House } from '@/types/core/house';
import { HousePerformanceItem } from '@/types/core/houses-performance';
import { Renter } from '@/types/core/renter';
import { ContractStatus } from '@/types/core/status';
import { CurrencyRevaluation } from '../../core/currency-revaluation-chart';
import { Metadata } from '../../core/metadata';
import { HouseOccupancyItem } from '../../model/houses-occupancy';

// Рахується на сервері по всіх договорах, незалежно від сторінки таблиці
export type RentalStats = {
  totalIncome: number;
  rentalDays: number;
  idleDays: number;
};

export type HouseByIdResponse = {
  houseDetail: House;
  occupancyReports: OccupancyReports;
  stats: RentalStats;
};

export type OccupancyReports = {
  data: Renter[];
  meta: Metadata;
};

export type OccupancyBase = {
  id: string;
  firstName: string;
  lastName: string;
  occupied: string | null;
  vacated: string | null;
  totalIncome: number;
  status: ContractStatus;
  contractId?: string;
};

export type CreateHouseResponse = House;
export type CreateHouseRequest = HouseFormData;

export type UpdateHouseResponse = House;
export type UpdateHouseRequest = Partial<HouseFormData> & { id: string };

export type OccupancyHousesPaginatedResponse = {
  data: HouseOccupancyItem[];
  meta: Metadata;
};

export type OccupancyHousesRequest = {
  id: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  order?: PaginationSortOrder;
};

export type CurrencyRevaluationResponse = CurrencyRevaluation[];

export type HousesResponse = {
  data: House[];
  meta: Metadata;
};

export type HousesPerformanceResponse = {
  data: HousePerformanceItem[];
  meta: Metadata;
};
