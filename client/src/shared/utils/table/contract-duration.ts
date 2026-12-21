import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  differenceInCalendarMonths,
  startOfDay,
} from 'date-fns';

// Округлюється лише «майже повний» місяць: 02.01–31.05 = 5 міс., а 19 днів так і лишаються 19 днями
const MONTH_END_TOLERANCE_DAYS = 3;

const splitMonthsAndDays = (start: Date, end: Date) => {
  let months = differenceInCalendarMonths(end, start);
  if (addMonths(start, months) > end) {
    months--;
  }

  const monthStart = addMonths(start, months);
  const days = differenceInCalendarDays(end, monthStart);
  const nextMonthLength = differenceInCalendarDays(addMonths(start, months + 1), monthStart);

  return nextMonthLength - days <= MONTH_END_TOLERANCE_DAYS
    ? { months: months + 1, days: 0 }
    : { months, days };
};

const formatWeeksAndDays = (days: number) => {
  if (days < 7) return `${days} дн.`;

  const weeks = Math.floor(days / 7);
  const remainingDays = days % 7;
  return [`${weeks} тиж.`, remainingDays > 0 ? `${remainingDays} дн.` : '']
    .filter(Boolean)
    .join(' ');
};

const formatDuration = (start: Date, end: Date) => {
  const { months: totalMonths, days } = splitMonthsAndDays(start, end);

  if (totalMonths === 0) {
    return formatWeeksAndDays(days);
  }

  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  const weeks = Math.floor(days / 7);

  return [
    years > 0 ? `${years} р.` : '',
    months > 0 ? `${months} міс.` : '',
    years === 0 && weeks > 0 ? `${weeks} тиж.` : '',
  ]
    .filter(Boolean)
    .join(' ');
};

const parseDay = (value: string | null | undefined) =>
  startOfDay(value ? new Date(value) : new Date());

// inclusiveEnd: дата завершення договору — останній день оренди (31.10.2025–31.10.2026 = 1 р.)
export const contractDuration = (
  occupied: string,
  vacated: string | null | undefined,
  { inclusiveEnd = true }: { inclusiveEnd?: boolean } = {},
) => {
  if (!occupied) {
    return '0 дн.';
  }

  const startDate = parseDay(occupied);
  const rawEndDate = parseDay(vacated);
  const endDate = inclusiveEnd ? addDays(rawEndDate, 1) : rawEndDate;

  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
    return '0 дн.';
  }

  const [start, end] = startDate > endDate ? [endDate, startDate] : [startDate, endDate];

  return formatDuration(start, end);
};

// Простій між договорами: від дня після останнього дня оренди до заселення наступного
// (виселення 12.10, заселення 31.10 → вільно 13.10–30.10 = 18 дн.)
export const vacancyDuration = (lastRentedDay: string, nextOccupied: string) =>
  contractDuration(addDays(parseDay(lastRentedDay), 1).toISOString(), nextOccupied, {
    inclusiveEnd: false,
  });
