import { TableHead } from '@/shared/ui/table';
import { cn } from '@/shared/utils/cn';
import { flexRender, type Header } from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

type Props<TData> = {
  header: Header<TData, unknown>;
  className?: string;
};

const sortLabel = { asc: 'за зростанням', desc: 'за спаданням' } as const;

export const SortableTableHead = <TData,>({ header, className }: Props<TData>) => {
  const content = header.isPlaceholder
    ? null
    : flexRender(header.column.columnDef.header, header.getContext());

  if (!header.column.getCanSort()) {
    return <TableHead className={className}>{content}</TableHead>;
  }

  const sorted = header.column.getIsSorted();
  const Icon = sorted === 'asc' ? ArrowUp : sorted === 'desc' ? ArrowDown : ArrowUpDown;

  return (
    <TableHead
      className={className}
      aria-sort={sorted ? (sorted === 'asc' ? 'ascending' : 'descending') : 'none'}
    >
      <button
        type="button"
        onClick={header.column.getToggleSortingHandler()}
        className={cn(
          'inline-flex items-center gap-1 rounded-sm transition-colors hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          sorted && 'text-text',
        )}
        title={sorted ? `Відсортовано ${sortLabel[sorted]}` : 'Сортувати'}
      >
        {content}
        <Icon className={cn('size-3.5 shrink-0', !sorted && 'opacity-40')} aria-hidden />
      </button>
    </TableHead>
  );
};
