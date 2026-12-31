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
  | 'creation'
  | 'empire'
  | 'war'
  | 'politics'
  | 'culture'
  | 'science'
  | 'economy';

export interface HistoricalEvent {
  id: string;
  /** Negative = BC (e.g. -2333 = BC 2333), positive = AD */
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
  order: number;
  timeLabel: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  summary: string;
  impact: string;
  visualMode: 'creation_light' | 'eden' | 'flood' | 'babel' | 'first_nations';
  accentColor: string;
  highlights: { label: string; value: string }[];
  keyPoints: {
    lat: number;
    lng: number;
    label: string;
    detail: string;
  }[];
  arcs?: {
    from: [number, number];
    to: [number, number];
    label?: string;
  }[];
}

export type ActionType = 'invasion' | 'counterattack' | 'revolution' | 'alliance' | 'voyage' | 'collapse';

export interface HistoricalAction {
  id: string;
  startYear: number;
  endYear: number;
  type: ActionType;
  label: string;
  actor: string;
  target?: string;
  /** [lng, lat] */
  from: [number, number];
  /** [lng, lat] - same as `from` for stationary pulses like revolutions/collapses */
  to: [number, number];
  color: string;
  description: string;
}

export interface WorldCity {
  nameKo: string;
  nameEn: string;
  lat: number;
  lng: number;
  region: RegionId;
  /** Minimum zoom level at which this city label appears */
  minZoom: number;
  isKorea?: boolean;
  /** Optional historical name note */
  ancientName?: string;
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
