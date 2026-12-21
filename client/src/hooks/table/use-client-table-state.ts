import { DEFAULT_PAGE_SIZE, DEFAULT_START_PAGE } from '@/shared/constants/table';
import {
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type OnChangeFn,
  type PaginationState,
  type SortingState,
} from '@tanstack/react-table';
import { useState } from 'react';

// Для таблиць, де всі дані вже завантажені: сортування й пагінація по всьому набору на клієнті
export const useClientTableState = () => {
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: DEFAULT_START_PAGE,
    pageSize: DEFAULT_PAGE_SIZE,
  });
  const [sorting, setSorting] = useState<SortingState>([]);

  const onSortingChange: OnChangeFn<SortingState> = updater => {
    setSorting(updater);
    setPagination(prev => ({ ...prev, pageIndex: DEFAULT_START_PAGE }));
  };

  const onLimitChange = (pageSize: number) =>
    setPagination({ pageIndex: DEFAULT_START_PAGE, pageSize });

  const tableOptions = {
    enableMultiSort: false,
    state: { pagination, sorting },
    onSortingChange,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  };

  return { limit: pagination.pageSize, onLimitChange, tableOptions };
};
