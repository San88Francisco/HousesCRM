'use client';

import { EmptyState } from '@/components/chart-states/EmptyState';
import { ErrorState } from '@/components/chart-states/ErrorState';
import { AllContractsTableColumns } from '@/shared/constants/all-contracts';
import { ALL_CONTRACTS_PAGE } from '@/shared/constants/all-contracts/copy';
import {
  allContractsCardClassName,
  allContractsCardContentClassName,
  allContractsHeaderStackClassName,
  fullWidthClassName,
} from '@/shared/constants/styles/contracts-table';
import { useServerTableState } from '@/hooks/table/use-server-table-state';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { useGetContractsQuery } from '@/store/api/contracts-api';
import { RentersOccupancyTableSkeleton } from '@/widgets/skeletons/renters-occupancy-table-skeleton';
import { getCoreRowModel, useReactTable } from '@tanstack/react-table';
import { ContractsTable } from './ContractsTable';

export const AllContracts = () => {
  const { query, limit, onLimitChange, tableOptions } = useServerTableState();

  const { data, isLoading, isError, error } = useGetContractsQuery(query);
  const isEmpty = !data?.data.length;

  const table = useReactTable({
    ...tableOptions,
    data: data?.data ?? [],
    columns: AllContractsTableColumns,
    pageCount: data?.meta?.totalPages ?? 1,
    getCoreRowModel: getCoreRowModel(),
  });

  if (isLoading) return <RentersOccupancyTableSkeleton rows={limit} />;

  if (isError) return <ErrorState className={fullWidthClassName} error={error} />;

  if (isEmpty) return <EmptyState className={fullWidthClassName} />;

  return (
    <Card className={allContractsCardClassName}>
      <CardHeader>
        <div className={allContractsHeaderStackClassName}>
          <CardTitle>{ALL_CONTRACTS_PAGE.title}</CardTitle>
          <CardDescription>{ALL_CONTRACTS_PAGE.description}</CardDescription>
        </div>
      </CardHeader>

      <CardContent className={allContractsCardContentClassName}>
        <ContractsTable table={table} limit={limit} onLimitChange={onLimitChange} />
      </CardContent>
    </Card>
  );
};
