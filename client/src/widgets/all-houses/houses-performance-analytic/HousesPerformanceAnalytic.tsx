'use client';
import { EmptyState } from '@/components/chart-states/EmptyState';
import { ErrorState } from '@/components/chart-states/ErrorState';
import { useServerTableState } from '@/hooks/table/use-server-table-state';
import { useGetHousesPerformanceQuery } from '@/store/api/houses-api';
import { PaginationSortBy, PaginationSortOrder } from '@/types/core/pagination';

import { useToastOnError } from '@/hooks';
import { HousesPerformanceTableColumns } from '@/shared/constants/house/houses-performance-analytic';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { HousesPerformanceTableSkeleton } from '@/widgets/skeletons/houses-performance-table-skeleton';
import { getCoreRowModel, useReactTable } from '@tanstack/react-table';
import { HousesPerformanceTable } from './HousesPerformanceTable';

export const HousesPerformanceAnalytic = () => {
  // Без вибраної колонки — від нових. Усі сторінки запитуються з тими самими параметрами сортування.
  const { query, limit, onLimitChange, tableOptions } = useServerTableState<PaginationSortBy>({
    sortBy: PaginationSortBy.CREATED_AT,
    order: PaginationSortOrder.DESC,
  });

  const { data, isLoading, isError, error } = useGetHousesPerformanceQuery(query);
  const isEmpty = !isLoading && !data?.data.length;

  useToastOnError(
    isError,
    'Не вдалось завантажити таблицю огляду квартир',
    'HousesPerformanceAnalytic',
  );

  const table = useReactTable({
    ...tableOptions,
    data: data?.data ?? [],
    columns: HousesPerformanceTableColumns,
    pageCount: data?.meta?.totalPages ?? 1,
    getCoreRowModel: getCoreRowModel(),
  });

  if (isLoading) return <HousesPerformanceTableSkeleton rows={limit} />;

  if (isError) return <ErrorState className="w-full" error={error} />;

  if (isEmpty) return <EmptyState className="w-full" />;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader>
        <div className="flex flex-col gap-3">
          <CardTitle>Огляд квартир</CardTitle>
          <CardDescription>Зведений огляд результатів роботи кожної квартири</CardDescription>
        </div>
      </CardHeader>

      <CardContent>
        <HousesPerformanceTable table={table} limit={limit} onLimitChange={onLimitChange} />
      </CardContent>
    </Card>
  );
};
