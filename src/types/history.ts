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

/** 세계관/교육과정 모드: 교과서 모드(선사시대 기반) vs 창조·성경사 모드 */
export type WorldviewMode = 'textbook' | 'creation';

/** 연령별 학습 난이도: 초등(쉬운 이야기+음성) / 중등·한능검(교과서 단원+시험포인트+사료) / 일반·심화 */
export type EduLevel = 'elementary' | 'middle' | 'general';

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
  /** 3 = world-shaping / core Korean milestone, 2 = major event, 1 = detailed textbook event */
  importance: 1 | 2 | 3;
  summary: string;
  impact: string;
  keywords: string[];
  /** Optional worldview filter: 'creation' = 창조·성경사 모드 전용, 'textbook' = 교과서 모드 전용, undefined = 공통 */
  worldviewOnly?: WorldviewMode;
  /** Optional handcrafted elementary-friendly storytelling text */
  elementarySummary?: string;
  /** Optional middle-school / 한능검 curriculum unit label */
  curriculumUnit?: string;
  /** Optional primary source quote (사료) for middle/exam mode */
  primarySource?: string;
  /** Optional exam bullet points (한능검·내신 출제 핵심) */
  examPoints?: string[];
}

export interface PrologueStage {
  id: string;
  order: number;
  timeLabel: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  summary: string;
  elementarySummary?: string;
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
  from: [number, number];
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
  minZoom: number;
  isKorea?: boolean;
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

/** 게임형 탐험 미션 */
export interface MapQuest {
  id: string;
  title: string;
  subtitle: string;
  level: 'elementary' | 'middle' | 'all';
  worldviewOnly?: WorldviewMode;
  targetYear: number;
  focusRegion: RegionId;
  /** Event IDs the player must discover on the map (or click near their coordinates) */
  targetEventIds: string[];
  hint: string;
  rewardXp: number;
  rewardCardId: string;
  badgeName: string;
}

/** 객관식 퀴즈 (초등 이야기형 + 중등·한능검 사료/기출형) */
export interface QuizQuestion {
  id: string;
  level: 'elementary' | 'middle';
  worldviewOnly?: WorldviewMode;
  region: 'korea' | 'world' | 'bible';
  eraLabel: string;
  /** Optional historical source excerpt (사료) */
  sourceText?: string;
  question: string;
  choices: string[];
  answerIndex: number;
  explanation: string;
  relatedEventId?: string;
  rewardXp: number;
}

/** 수집 가능한 역사 인물/유물 카드 */
export interface CollectibleCard {
  id: string;
  name: string;
  title: string;
  era: string;
  region: 'korea' | 'world' | 'bible';
  rarity: 'R' | 'SR' | 'SSR';
  emoji: string;
  quote: string;
  bioElementary: string;
  bioMiddle: string;
  unlockHint: string;
  color: string;
}

export interface PlayerProgress {
  xp: number;
  completedQuestIds: string[];
  solvedQuizIds: string[];
  unlockedCardIds: string[];
  discoveredEventIds: string[];
  streakDays: number;
  lastActiveDate: string;
}
