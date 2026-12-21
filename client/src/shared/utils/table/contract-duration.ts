import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  differenceInCalendarMonths,
  startOfDay,
} from 'date-fns';

// Те саме правило, що й у calculateMonthsBetween на сервері: залишок від 15 днів — повний місяць.
// Тоді тривалість × щомісячний платіж = загальний дохід у таблиці.
const PARTIAL_MONTH_ROUND_UP_DAYS = 15;

const roundedMonthsBetween = (start: Date, end: Date) => {
  let months = differenceInCalendarMonths(end, start);
  if (addMonths(start, months) > end) {
    months--;
  }
  const remainingDays = differenceInCalendarDays(end, addMonths(start, months));
  return months + (remainingDays >= PARTIAL_MONTH_ROUND_UP_DAYS ? 1 : 0);
};

// inclusiveEnd: дата завершення договору — останній день оренди (02.01–31.05 = 5 міс.)
export const contractDuration = (
  occupied: string,
  vacated: string | null | undefined,
  { inclusiveEnd = true }: { inclusiveEnd?: boolean } = {},
) => {
  if (!occupied) {
    return '0 дн.';
  }

  const startDate = startOfDay(new Date(occupied));
  const rawEndDate = startOfDay(vacated ? new Date(vacated) : new Date());
  const endDate = inclusiveEnd ? addDays(rawEndDate, 1) : rawEndDate;

  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
    return '0 дн.';
  }

  const [start, end] = startDate > endDate ? [endDate, startDate] : [startDate, endDate];

  const totalMonths = roundedMonthsBetween(start, end);

  if (totalMonths > 0) {
    const years = Math.floor(totalMonths / 12);
    const months = totalMonths % 12;
    return [years > 0 ? `${years} р.` : '', months > 0 ? `${months} міс.` : '']
      .filter(Boolean)
      .join(' ');
  }

  const days = differenceInCalendarDays(end, start);

  if (days >= 7) {
    const weeks = Math.floor(days / 7);
    const remainingDays = days % 7;
    return [`${weeks} тиж.`, remainingDays > 0 ? `${remainingDays} дн.` : '']
      .filter(Boolean)
      .join(' ');
  }

  return `${days} дн.`;
};
