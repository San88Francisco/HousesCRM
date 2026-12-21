'use client';

import { EmptyState } from '@/components/chart-states/EmptyState';
import { ErrorState } from '@/components/chart-states/ErrorState';

import { useToastOnError } from '@/hooks';
import { RentersOccupancyTableColumns } from '@/shared/constants/all-renters';
import { useServerTableState } from '@/hooks/table/use-server-table-state';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { useGetRentersQuery } from '@/store/api/renters-api';
import { RentersOccupancyTableSkeleton } from '@/widgets/skeletons/renters-occupancy-table-skeleton';
import { getCoreRowModel, useReactTable } from '@tanstack/react-table';
import { RentersOccupancyTable } from './RentersOccupancyTable';

export const RentersOccupancy = () => {
  const { query, limit, onLimitChange, tableOptions } = useServerTableState();

  const { data, isLoading, isError, error } = useGetRentersQuery(query);
  const isEmpty = !data?.data.length;

  useToastOnError(isError, 'Не вдалось завантажити таблицю всіх орендарів', 'RentersOccupancy');

  const table = useReactTable({
    ...tableOptions,
    data: data?.data ?? [],
    columns: RentersOccupancyTableColumns,
    pageCount: data?.meta?.totalPages ?? 1,
    getCoreRowModel: getCoreRowModel(),
  });

  if (isLoading) return <RentersOccupancyTableSkeleton rows={limit} />;

  if (isError) return <ErrorState className="w-full" error={error} />;

  if (isEmpty) return <EmptyState className="w-full" />;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader>
        <div className="flex flex-col gap-3">
          <CardTitle>Всі Орендарі</CardTitle>
          <CardDescription>Усі орендарі, їх договори та фінансові результати.</CardDescription>
        </div>
      </CardHeader>

      <CardContent>
        <RentersOccupancyTable table={table} limit={limit} onLimitChange={onLimitChange} />
      </CardContent>
    </Card>
  );
};
