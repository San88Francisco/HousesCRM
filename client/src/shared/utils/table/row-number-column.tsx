import type { ColumnDef } from '@tanstack/react-table';

// Наскрізна нумерація між сторінками за позицією на поточній сторінці (працює і з серверним,
// і з клієнтським сортуванням). skip — рядки без номера (наприклад, простій між договорами).
export const rowNumberColumn = <TData,>(skip?: (row: TData) => boolean): ColumnDef<TData> => ({
  id: 'rowNumber',
  header: '№',
  enableSorting: false,
  cell: ({ row, table }) => {
    if (skip?.(row.original)) return null;

    const { pageIndex, pageSize } = table.getState().pagination;
    const pageRows = table.getRowModel().rows;
    const position = pageRows
      .slice(
        0,
        pageRows.findIndex(r => r.id === row.id),
      )
      .filter(r => !skip?.(r.original)).length;

    return <span className="tabular-nums text-muted">{pageIndex * pageSize + position + 1}</span>;
  },
});
