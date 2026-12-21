import { DEFAULT_PAGE_SIZE, DEFAULT_START_PAGE } from '@/shared/constants/table';
import { PaginationSortOrder } from '@/types/core/pagination';
import type {
  OnChangeFn,
  PaginationState,
  SortingState,
  TableOptions,
  Updater,
} from '@tanstack/react-table';
import { useState } from 'react';

export type ServerTableQuery<TSortBy extends string = string> = {
  page: number;
  limit: number;
  sortBy?: TSortBy;
  order?: PaginationSortOrder;
};

type DefaultSort<TSortBy extends string> = {
  sortBy: TSortBy;
  order: PaginationSortOrder;
};

const resolve = <T>(updater: Updater<T>, prev: T): T =>
  typeof updater === 'function' ? (updater as (old: T) => T)(prev) : updater;

// Стан таблиці з пагінацією та сортуванням на сервері: сервер сортує всі дані, клієнт лише показує сторінку.
// Без вибраної колонки — дефолтний порядок сервера (або defaultSort, якщо він заданий).
export const useServerTableState = <TSortBy extends string = string>(
  defaultSort?: DefaultSort<TSortBy>,
) => {
  const [pageIndex, setPageIndex] = useState<number>(DEFAULT_START_PAGE);
  const [limit, setLimit] = useState<number>(DEFAULT_PAGE_SIZE);
  const [sorting, setSorting] = useState<SortingState>([]);

  const activeSort = sorting[0];

  const query: ServerTableQuery<TSortBy> = activeSort
    ? {
        page: pageIndex + 1,
        limit,
        sortBy: activeSort.id as TSortBy,
        order: activeSort.desc ? PaginationSortOrder.DESC : PaginationSortOrder.ASC,
      }
    : { page: pageIndex + 1, limit, ...defaultSort };

  const onLimitChange = (nextLimit: number) => {
    setPageIndex(DEFAULT_START_PAGE);
    setLimit(nextLimit);
  };

  const onSortingChange: OnChangeFn<SortingState> = updater => {
    setSorting(prev => resolve(updater, prev));
    setPageIndex(DEFAULT_START_PAGE);
  };

  const onPaginationChange: OnChangeFn<PaginationState> = updater => {
    const next = resolve(updater, { pageIndex, pageSize: limit });

    if (next.pageSize !== limit) {
      setPageIndex(Math.floor((pageIndex * limit) / next.pageSize));
      setLimit(next.pageSize);
    } else {
      setPageIndex(next.pageIndex);
    }
  };

  const tableOptions = {
    manualPagination: true,
    manualSorting: true,
    enableMultiSort: false,
    state: {
      pagination: { pageIndex, pageSize: limit },
      sorting,
    },
    onSortingChange,
    onPaginationChange,
  } satisfies Partial<TableOptions<unknown>>;

  return { query, limit, onLimitChange, tableOptions, isSorted: Boolean(activeSort) };
};
