import type { ISODate } from '@/types';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

function toISODate(date: Date): ISODate {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseISODate(value: ISODate): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function today(): ISODate {
  return toISODate(new Date());
}

export function daysFromToday(offset: number): ISODate {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return toISODate(date);
}

export function daysUntil(value: ISODate): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  const diff = parseISODate(value).getTime() - parseISODate(today()).getTime();
  return Math.round(diff / msPerDay);
}

export function formatDate(value: ISODate): string {
  const date = parseISODate(value);
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}

export function formatDateWithWeekday(value: ISODate): string {
  const date = parseISODate(value);
  return `${formatDate(value)} ${WEEKDAYS[date.getDay()]}요일`;
}

export function formatDday(value: ISODate): string {
  const days = daysUntil(value);
  if (days === 0) return '오늘';
  if (days === 1) return '내일';
  return days > 0 ? `D-${days}` : `D+${-days}`;
}

export type MonthGroup<T> = { key: string; label: string; items: T[] };

export function groupByMonth<T>(items: T[], getDate: (item: T) => ISODate): MonthGroup<T>[] {
  const currentYear = today().slice(0, 4);
  const groups: MonthGroup<T>[] = [];
  for (const item of items) {
    const key = getDate(item).slice(0, 7);
    const last = groups[groups.length - 1];
    if (last && last.key === key) {
      last.items.push(item);
      continue;
    }
    const [year, month] = key.split('-');
    const label = year === currentYear ? `${Number(month)}월` : `${year}년 ${Number(month)}월`;
    groups.push({ key, label, items: [item] });
  }
  return groups;
}
