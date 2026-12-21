import { formatCurrency } from '@/shared/utils/table/formatters';
import { HousePerformanceItem } from '@/types/core/houses-performance';
import { HouseNameCell } from '@/widgets/all-houses/houses-performance-analytic/HouseNameCell';
import { HouseDeleteButton } from '@/widgets/modals/house-modal/HouseDeleteButton';
import { HouseEditButton } from '@/widgets/modals/house-modal/HouseEditButton';
import { rowNumberColumn } from '@/shared/utils/table/row-number-column';
import { ColumnDef } from '@tanstack/react-table';
import { formatCurrencyOptions } from '../currency';

// id колонок = sortBy на сервері
export const HousesPerformanceTableColumns: ColumnDef<HousePerformanceItem>[] = [
  rowNumberColumn<HousePerformanceItem>(),
  {
    accessorKey: 'apartmentName',
    header: 'Квартира',
    cell: ctx => (
      <HouseNameCell houseId={ctx.row.original.id} apartmentName={ctx.getValue<string>()} />
    ),
  },
  {
    accessorKey: 'rentersCount',
    header: 'Орендарі',
  },
  {
    accessorKey: 'totalRevenue',
    header: 'Дохід',
    cell: ctx => (
      <span className="font-semibold">
        {formatCurrency(ctx.getValue<number>(), formatCurrencyOptions)}
      </span>
    ),
  },
  {
    accessorKey: 'currentPayment',
    header: 'Поточний платіж',
    cell: ctx => (
      <span className="font-semibold">
        {formatCurrency(ctx.getValue<number>(), formatCurrencyOptions)}
      </span>
    ),
  },
  {
    id: 'actions',
    header: 'Дії',
    enableSorting: false,
    cell: ctx => (
      <div
        className="flex items-center justify-center gap-0.5"
        onClick={e => e.stopPropagation()}
        role="presentation"
      >
        <HouseEditButton houseId={ctx.row.original.id} />
        <HouseDeleteButton houseId={ctx.row.original.id} />
      </div>
    ),
  },
];
