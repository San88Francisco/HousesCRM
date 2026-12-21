'use client';

import { EmptyState } from '@/components/chart-states/EmptyState';
import { ErrorState } from '@/components/chart-states/ErrorState';

import { useToastOnError } from '@/hooks';
import { useServerTableState } from '@/hooks/table/use-server-table-state';
import { useGetAllContractsByRenterIdPaginatedQuery } from '@/store/api/renters-api';
import { AllRentersContractsTableColumns } from '@/shared/constants/current-renter';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { getCoreRowModel, useReactTable } from '@tanstack/react-table';
import { useParams } from 'next/navigation';
import { RenterReportTableSkeleton } from '../skeletons/renter-skeleton/RenterReportTableSkeleton';
import { TableRenter } from './TableRenter';

export const RenterReportCard = () => {
  const { id } = useParams<{ id: string }>();

  const { query, limit, onLimitChange, tableOptions } = useServerTableState();

  const { data, isLoading, isError, error } = useGetAllContractsByRenterIdPaginatedQuery(
    { renterId: id ?? '', ...query },
    { skip: !id },
  );
  const isEmpty = !isLoading && !data?.data.length;

  useToastOnError(isError, 'Не вдалось завантажити таблицю історії оренди', 'RenterReportCard');

  const table = useReactTable({
    ...tableOptions,
    data: data?.data ?? [],
    columns: AllRentersContractsTableColumns,
    pageCount: data?.meta?.totalPages ?? 1,
    getCoreRowModel: getCoreRowModel(),
  });

  if (isLoading) return <RenterReportTableSkeleton />;

  if (isError) return <ErrorState className="w-full" error={error} />;

  if (isEmpty) return <EmptyState className="w-full" />;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader>
        <CardTitle>Історія договорів орендаря</CardTitle>
        <CardDescription>
          Хронологія орендних договорів орендаря та їх фінансових результатів.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <TableRenter table={table} limit={limit} onLimitChange={onLimitChange} />
      </CardContent>
    </Card>
  );
};
