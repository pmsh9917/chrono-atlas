export type RegionId =
  | 'korea'
  | 'east_asia'
  | 'europe'
  | 'middle_east'
  | 'south_asia'
  | 'africa'
  | 'americas'
  | 'oceania'
  | 'global';

export type EventCategory =
  | 'cosmic'
  | 'empire'
  | 'war'
  | 'politics'
  | 'culture'
  | 'science'
  | 'economy';

export interface HistoricalEvent {
  id: string;
  /** Astronomical/Historical year: negative = BC (e.g. -2333 = BC 2333), positive = AD */
  year: number;
  /** Optional month 1..12 */
  month?: number;
  /** Optional day 1..31 */
  day?: number;
  /** Optional end year for multi-year events */
  endYear?: number;
  title: string;
  titleEn: string;
  region: RegionId;
  category: EventCategory;
  lat: number;
  lng: number;
  locationName: string;
  polity?: string;
  /** 3 = world-shaping / core Korean milestone, 2 = major event, 1 = detailed event */
  importance: 1 | 2 | 3;
  summary: string;
  impact: string;
  keywords: string[];
}

export interface PrologueStage {
  id: string;
  /** Virtual timeline index from -8 (Big Bang) to -1 (Neolithic) */
  order: number;
  timeLabel: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  summary: string;
  impact: string;
  visualMode: 'bigbang' | 'earth' | 'life' | 'pangaea' | 'dinosaurs' | 'sapiens' | 'migration' | 'neolithic';
  accentColor: string;
  highlights: { label: string; value: string }[];
  keyPoints: {
    lat: number;
    lng: number;
    label: string;
    detail: string;
  }[];
  /** Optional migration arcs for Out of Africa etc. */
  arcs?: {
    from: [number, number];
    to: [number, number];
    label?: string;
  }[];
}

export interface PolityInfo {
  key: string;
  nameKo: string;
  nameEn: string;
  period: string;
  capital?: string;
  region: RegionId;
  color: string;
  summary: string;
  notableFigures?: string[];
  /** Aliases in GeoJSON NAME/SUBJECTO/PARTOF */
  aliases: string[];
}

export interface MapSnapshotMeta {
  year: number;
  file: string;
  features: number;
}

export interface EraBand {
  id: string;
  name: string;
  shortName: string;
  startYear: number;
  endYear: number;
  isPrologue?: boolean;
  prologueIndex?: number;
  color: string;
  description: string;
}

export interface ClickedLocationContext {
  lng: number;
  lat: number;
  polityRawName: string | null;
  polityNameKo: string | null;
  polityInfo: PolityInfo | null;
  subjectTo?: string | null;
  partOf?: string | null;
  nearbyEventsAtTime: HistoricalEvent[];
  locationTimeline: HistoricalEvent[];
}
