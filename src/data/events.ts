import type { HistoricalEvent, EventCategory, RegionId } from '../types/history';
import { KOREA_EVENTS } from './koreaEvents';
import { WORLD_EVENTS } from './worldEvents';
import { MORE_EVENTS } from './moreEvents';

export const ALL_EVENTS: HistoricalEvent[] = [...KOREA_EVENTS, ...WORLD_EVENTS, ...MORE_EVENTS].sort(
  (a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    return (a.month ?? 0) - (b.month ?? 0);
  }
);

export const REGION_META: Record<
  RegionId,
  { label: string; badge: string; center: [number, number]; zoom: number }
> = {
  global: { label: '전 세계', badge: '🌍', center: [20, 22], zoom: 1.05 },
  korea: { label: '한반도 (한국사)', badge: '🇰🇷', center: [127.6, 37.6], zoom: 7.5 },
  east_asia: { label: '동아시아', badge: '🏯', center: [115, 35], zoom: 3.1 },
  europe: { label: '유럽·지중해', badge: '🏛', center: [15, 48], zoom: 3.4 },
  middle_east: { label: '중동·서아시아', badge: '🕌', center: [44, 31], zoom: 3.3 },
  south_asia: { label: '인도·동남아', badge: '🪷', center: [88, 18], zoom: 3.0 },
  africa: { label: '아프리카', badge: '🌍', center: [20, 4], zoom: 2.3 },
  americas: { label: '아메리카', badge: '🗽', center: [-82, 16], zoom: 2.0 },
  oceania: { label: '태평양·오세아니아', badge: '🌊', center: [135, -18], zoom: 2.6 },
};

export const CATEGORY_META: Record<
  EventCategory,
  { label: string; color: string; bg: string; border: string }
> = {
  cosmic: {
    label: '태초·선사',
    color: '#c084fc',
    bg: 'rgba(168, 85, 247, 0.16)',
    border: 'rgba(192, 132, 252, 0.4)',
  },
  empire: {
    label: '건국·흥망',
    color: '#fbbf24',
    bg: 'rgba(245, 158, 11, 0.16)',
    border: 'rgba(251, 191, 36, 0.4)',
  },
  war: {
    label: '전쟁·정복',
    color: '#fb7185',
    bg: 'rgba(244, 63, 94, 0.16)',
    border: 'rgba(251, 113, 133, 0.4)',
  },
  politics: {
    label: '정치·혁명',
    color: '#38bdf8',
    bg: 'rgba(14, 165, 233, 0.16)',
    border: 'rgba(56, 189, 248, 0.4)',
  },
  culture: {
    label: '문화·사상',
    color: '#a78bfa',
    bg: 'rgba(139, 92, 246, 0.16)',
    border: 'rgba(167, 139, 250, 0.4)',
  },
  science: {
    label: '과학·기술',
    color: '#34d399',
    bg: 'rgba(16, 185, 129, 0.16)',
    border: 'rgba(52, 211, 153, 0.4)',
  },
  economy: {
    label: '교역·탐험',
    color: '#f59e0b',
    bg: 'rgba(217, 119, 6, 0.16)',
    border: 'rgba(245, 158, 11, 0.4)',
  },
};

export function formatYear(year: number, month?: number | null, day?: number): string {
  const yStr = year < 0 ? `BC ${Math.abs(Math.round(year))}년` : year === 0 ? 'AD 1년' : `AD ${Math.round(year)}년`;
  if (month && month >= 1 && month <= 12) {
    if (day) return `${yStr} ${month}월 ${day}일`;
    return `${yStr} ${month}월`;
  }
  return yStr;
}

/**
 * Window of years around `currentYear` that should glow as "active" on the map,
 * adapting naturally to historical time scale (wider in ancient times, sharper in modern times).
 */
export function getActiveYearWindow(year: number, hasMonthFilter: boolean): number {
  if (hasMonthFilter) return 0;
  if (year < -1000) return 220;
  if (year < 0) return 75;
  if (year < 1000) return 45;
  if (year < 1500) return 28;
  if (year < 1800) return 15;
  if (year < 1900) return 7;
  return 3;
}

export function getEventsForTime(
  year: number,
  month: number | null,
  scope: 'all' | 'korea' | 'world',
  category: EventCategory | 'all'
): HistoricalEvent[] {
  const win = getActiveYearWindow(year, month !== null);

  return ALL_EVENTS.filter((e) => {
    if (scope === 'korea' && e.region !== 'korea') return false;
    if (scope === 'world' && e.region === 'korea') return false;
    if (category !== 'all' && e.category !== category) return false;

    if (month !== null) {
      // Exact year & month (or spanning that year, or matching year with unspecified month)
      const inYear = e.endYear ? year >= e.year && year <= e.endYear : Math.abs(e.year - year) <= 1;
      if (!inYear) return false;
      if (e.year === year && e.month === month) return true;
      if (e.year === year && !e.month) return true;
      if (e.endYear && year >= e.year && year <= e.endYear) return true;
      return false;
    }

    if (e.endYear && year >= e.year && year <= e.endYear) return true;
    return Math.abs(e.year - year) <= win;
  }).sort((a, b) => {
    const da = Math.abs(a.year - year);
    const db = Math.abs(b.year - year);
    if (da !== db) return da - db;
    return b.importance - a.importance;
  });
}

/**
 * Great-circle-like quick degree distance to extract the chronological timeline of events
 * around any clicked point on the map.
 */
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function getEventsNearLocation(lat: number, lng: number, radiusKm: number): HistoricalEvent[] {
  return ALL_EVENTS.filter((e) => haversineKm(lat, lng, e.lat, e.lng) <= radiusKm).sort(
    (a, b) => a.year - b.year
  );
}
