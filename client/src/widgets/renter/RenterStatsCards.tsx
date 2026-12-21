'use client';

import { formatCurrencyOptions } from '@/shared/constants/currency';
import { StatCard } from '@/shared/ui/stat-card';
import { StatsCardsSkeleton } from '@/widgets/skeletons/stats-cards-skeleton';
import { formatTotalDays } from '@/shared/utils/house/house-stats';
import { formatCurrency } from '@/shared/utils/table/formatters';
import { useGetAllContractsByRenterIdQuery } from '@/store/api/renters-api';
import { FileStack, Hourglass, TrendingUp } from 'lucide-react';
import { useParams } from 'next/navigation';

export const RenterStatsCards = () => {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading } = useGetAllContractsByRenterIdQuery(
    { renterId: id ?? '' },
    { skip: !id },
  );

  if (isLoading) return <StatsCardsSkeleton />;

  const { totalIncome = 0, rentalDays: livedDays = 0 } = data?.stats ?? {};
  const contractsTotal = data?.allContractsByRenterId?.meta?.total ?? 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <StatCard
        variant="yellow"
        icon={TrendingUp}
        label="Загальний дохід"
        value={formatCurrency(totalIncome, formatCurrencyOptions)}
        description="За всі договори оренди"
      />
      <StatCard
        variant="purple"
        icon={Hourglass}
        label="Час проживання"
        value={formatTotalDays(livedDays)}
        description="Сума тривалості за договорами"
      />
      <StatCard
        variant="sky"
        icon={FileStack}
        label="Договорів"
        value={String(contractsTotal)}
        description="Кількість орендних договорів"
      />
    </div>
  );
};
