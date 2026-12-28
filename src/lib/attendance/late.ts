import { ACADEMY } from '../constants';

export interface LateEvaluation {
  checkDateIst: string;
  currentTimeIst: string;
  isLate: boolean;
  minutesLate: number;
}

/**
 * Returns the calendar date (YYYY-MM-DD) and 24-hour clock time (HH:MM) in IST.
 */
export function getIstDateAndTime(date: Date = new Date()): {
  dateStr: string;
  timeStr: string;
  totalMinutes: number;
} {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: ACADEMY.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '00';
  const year = get('year');
  const month = get('month');
  const day = get('day');
  const rawHour = Number(get('hour'));
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(get('minute'));

  return {
    dateStr: `${year}-${month}-${day}`,
    timeStr: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
    totalMinutes: hour * 60 + minute,
  };
}

/**
 * Evaluates whether a staff QR check-in is late against an IST HH:MM cutoff.
 */
export function evaluateStaffCheckInLate(
  cutoffHHMM: string,
  now: Date = new Date(),
): LateEvaluation {
  const { dateStr, timeStr, totalMinutes } = getIstDateAndTime(now);
  const match = /^(\d{2}):(\d{2})$/.exec(cutoffHHMM);
  const cutoffHour = match ? Number(match[1]) : 18;
  const cutoffMin = match ? Number(match[2]) : 10;
  const cutoffTotal = cutoffHour * 60 + cutoffMin;

  const diff = totalMinutes - cutoffTotal;
  return {
    checkDateIst: dateStr,
    currentTimeIst: timeStr,
    isLate: diff > 0,
    minutesLate: diff > 0 ? diff : 0,
  };
}

export function getIndianFinancialYearLabel(date: Date = new Date()): string {
  const { dateStr } = getIstDateAndTime(date);
  const [yearStr = '2026', monthStr = '04'] = dateStr.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const startYear = month >= 4 ? year : year - 1;
  const endTwoDigits = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endTwoDigits}`;
}
