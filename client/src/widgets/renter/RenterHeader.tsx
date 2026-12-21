'use client';

import { ErrorState } from '@/components/chart-states/ErrorState';
import { formatCurrencyOptions } from '@/shared/constants/currency';

import { Badge } from '@/shared/ui/badge';
import { formatDate } from '@/shared/utils/format';
import { formatTotalDays } from '@/shared/utils/house/house-stats';
import { formatCurrency } from '@/shared/utils/table/formatters';
import { useGetAllContractsByRenterIdQuery } from '@/store/api/renters-api';
import { ContractStatus } from '@/types/core/status';

import {
  CircleCheck,
  CircleDollarSign,
  CircleOff,
  Clock,
  Hourglass,
  UserRound,
} from 'lucide-react';
import { useParams } from 'next/navigation';
import { getStatusLabel } from '@/shared/utils/create-update-contract-form/status-labels';
import { RenterHeaderSkeleton } from '../skeletons/renter-skeleton/RenterHeaderSkeleton';

export const RenterHeader = () => {
  const { id } = useParams<{ id: string }>();

  const { data, isLoading, isError, error } = useGetAllContractsByRenterIdQuery(
    {
      renterId: id,
    },
    {
      skip: !id,
    },
  );

  if (isLoading) return <RenterHeaderSkeleton />;
  if (isError || !data) return <ErrorState className="w-full" error={error} />;
  const { firstName, lastName, age, occupied, vacated, totalIncome, status } = data.oneRenterReport;

  const isActive = status === ContractStatus.ACTIVE;
  const statusText = getStatusLabel(status);
  const StatusIcon = isActive ? CircleCheck : CircleOff;

  const items = [
    { key: 'age', Icon: UserRound, text: `${age} років.` },
    {
      key: 'dates',
      Icon: Clock,
      text: isActive
        ? `Проживає з ${formatDate(occupied)} до тепер`
        : `Проживав з ${formatDate(occupied)} по ${formatDate(vacated)}`,
    },
    // Сума періодів за договорами (без перерв між ними), як у картці «Час проживання»
    {
      key: 'duration',
      Icon: Hourglass,
      text: `Загалом ${formatTotalDays(data.stats?.rentalDays ?? 0)}`,
    },
    {
      key: 'income',
      Icon: CircleDollarSign,
      text: `Прибуток ${formatCurrency(totalIncome ?? 0, formatCurrencyOptions)}`,
    },
  ];

  return (
    <div className="space-y-2 sm:space-y-3">
      <div className="flex justify-between items-center">
        <h1 className="text-xl sm:text-2xl font-semibold leading-tight">
          {firstName} {lastName}
        </h1>
        <Badge variant={isActive ? 'active' : 'inactive'}>{statusText}</Badge>
      </div>
      <div className="flex items-center gap-2 text-sm sm:text-base font-semibold">
        <StatusIcon className="w-4 h-4 sm:w-5 sm:h-5 text-text mt-[2px] opacity-90" />
        <span className="text-text break-words opacity-75">{statusText}</span>
      </div>
      <div className="flex flex-wrap gap-2 sm:gap-4 text-xs sm:text-sm text-muted-text">
        {items.map(({ key, Icon, text }) => (
          <div key={key} className="flex items-center gap-1 rounded-full bg-muted/60 py-1">
            <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-text opacity-95" />
            <span className="text-text whitespace-nowrap opacity-75">{text}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
