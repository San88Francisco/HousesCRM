'use client';

import { EmptyState } from '@/components/chart-states/EmptyState';
import { ErrorState } from '@/components/chart-states/ErrorState';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';

import { useToastOnError } from '@/hooks';
import { useServerTableState } from '@/hooks/table/use-server-table-state';
import { useGetHouseByIdOccupancyQuery } from '@/store/api/houses-api';
import { HouseOccupancyTableColumns } from '@/shared/constants/house';
import { HouseOccupancyItem } from '@/types/model/houses-occupancy';
import {
  breakBetweenContracts,
  type OccupancyWithVacancy,
} from '@/shared/utils/house/break-between-contracts';
import { getCoreRowModel, useReactTable } from '@tanstack/react-table';
import { useParams } from 'next/navigation';
import { HouseOccupancyTableSkeleton } from '../skeletons/house-occupancy/HouseOccupancyTableSkeleton';
import { HouseOccupancyTable } from './HouseOccupancyTable';

export const HouseOccupancyCard = () => {
  const { id } = useParams<{ id: string }>();

  const { query, limit, onLimitChange, tableOptions, isSorted } = useServerTableState();

  const { data, isLoading, isError, error } = useGetHouseByIdOccupancyQuery(
    { id: id ?? '', ...query },
    { skip: !id },
  );
  const rows = (data?.data ?? []) as HouseOccupancyItem[];
  const isEmpty = !isLoading && rows.length === 0;

  useToastOnError(isError, 'Не вдалось завантажити таблицю історії оренди', 'HouseOccupancyCard');

  // Простій між договорами має сенс лише в хронологічному (дефолтному) порядку
  const tableRows: OccupancyWithVacancy<HouseOccupancyItem>[] = isSorted
    ? rows
    : breakBetweenContracts(rows);

  const table = useReactTable({
    ...tableOptions,
    data: tableRows,
    columns: HouseOccupancyTableColumns,
    pageCount: data?.meta?.totalPages ?? 1,
    getCoreRowModel: getCoreRowModel(),
  });

  if (isLoading) return <HouseOccupancyTableSkeleton rows={limit} />;
  if (isError) return <ErrorState className="w-full" error={error} />;
  if (isEmpty) return <EmptyState className="w-full" />;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader>
        <div className="flex flex-col gap-3">
          <CardTitle>Історія оренди</CardTitle>
          <CardDescription>
            Хронологія орендних контрактів та їх фінансових результатів.
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent>
        <HouseOccupancyTable table={table} limit={limit} onLimitChange={onLimitChange} />
      </CardContent>
    </Card>
  );
};
