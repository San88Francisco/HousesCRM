import { addDays } from 'date-fns';

import { contractDuration } from '@/shared/utils/table/contract-duration';

// Те саме округлення, що й у колонці «Тривалість»
export const formatTotalDays = (totalDays: number): string => {
  if (totalDays <= 0) return '0 дн.';

  const start = new Date(2000, 0, 1);
  const end = addDays(start, totalDays);
  return contractDuration(start.toISOString(), end.toISOString(), { inclusiveEnd: false });
};
