import type { HistoricalEvent, RegionId, EventCategory, WorldviewMode } from '../types/history';

/**
 * Compact strongly-typed tuple format for 400+ textbook & exam-essential historical events.
 * Keeps bundle size tiny while delivering full elementary, middle/exam, and primary-source metadata.
 */
export interface CompactTextbookRow {
  id: string;
  y: number;
  m?: number;
  t: string;
  en: string;
  r: RegionId;
  c: EventCategory;
  lat: number;
  lng: number;
  loc: string;
  pol: string;
  imp?: 1 | 2 | 3;
  sum: string;
  elem: string;
  impTxt: string;
  unit: string;
  exam: string[];
  src?: string;
  kw: string[];
  wv?: WorldviewMode;
}

export function expandTextbookRows(rows: CompactTextbookRow[]): HistoricalEvent[] {
  return rows.map((row) => ({
    id: row.id,
    year: row.y,
    ...(row.m ? { month: row.m } : {}),
    title: row.t,
    titleEn: row.en,
    region: row.r,
    category: row.c,
    lat: row.lat,
    lng: row.lng,
    locationName: row.loc,
    polity: row.pol,
    importance: row.imp ?? 1,
    summary: row.sum,
    elementarySummary: row.elem,
    impact: row.impTxt,
    curriculumUnit: row.unit,
    examPoints: row.exam,
    ...(row.src ? { primarySource: row.src } : {}),
    keywords: row.kw,
    ...(row.wv ? { worldviewOnly: row.wv } : {}),
  }));
}
