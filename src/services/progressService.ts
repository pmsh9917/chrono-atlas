import type { PlayerProgress, WorldviewMode, EduLevel } from '../types/history';

const PROGRESS_KEY = 'chrono_atlas_player_progress_v1';
const PREFS_KEY = 'chrono_atlas_edu_prefs_v1';

export interface EduPreferences {
  worldview: WorldviewMode;
  eduLevel: EduLevel;
}

const DEFAULT_PREFS: EduPreferences = {
  worldview: 'creation',
  eduLevel: 'elementary',
};

export function loadEduPreferences(): EduPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw);
    return {
      worldview: parsed.worldview === 'textbook' ? 'textbook' : 'creation',
      eduLevel:
        parsed.eduLevel === 'elementary' || parsed.eduLevel === 'middle' || parsed.eduLevel === 'general'
          ? parsed.eduLevel
          : 'elementary',
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function saveEduPreferences(prefs: EduPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

const DEFAULT_PROGRESS: PlayerProgress = {
  xp: 0,
  completedQuestIds: [],
  solvedQuizIds: [],
  unlockedCardIds: ['card-dangun'], // Starter welcome card!
  discoveredEventIds: [],
  streakDays: 1,
  lastActiveDate: todayIso(),
};

export function loadPlayerProgress(): PlayerProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS, lastActiveDate: todayIso() };
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const today = todayIso();
    let streak = parsed.streakDays || 1;
    if (parsed.lastActiveDate && parsed.lastActiveDate !== today) {
      const prev = new Date(parsed.lastActiveDate);
      const curr = new Date(today);
      const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays === 1) streak += 1;
      else if (diffDays > 1) streak = 1;
    }
    return {
      xp: parsed.xp || 0,
      completedQuestIds: parsed.completedQuestIds || [],
      solvedQuizIds: parsed.solvedQuizIds || [],
      unlockedCardIds: parsed.unlockedCardIds?.length ? parsed.unlockedCardIds : ['card-dangun'],
      discoveredEventIds: parsed.discoveredEventIds || [],
      streakDays: streak,
      lastActiveDate: today,
    };
  } catch {
    return { ...DEFAULT_PROGRESS, lastActiveDate: todayIso() };
  }
}

export function savePlayerProgress(progress: PlayerProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // ignore
  }
}

export function getLevelInfo(xp: number): {
  level: number;
  rankTitle: string;
  currentLevelXp: number;
  nextLevelXp: number;
  pct: number;
} {
  const level = Math.floor(xp / 120) + 1;
  const currentLevelXp = xp % 120;
  const nextLevelXp = 120;
  const rankTitle =
    level >= 10
      ? '전설의 역사 마스터'
      : level >= 7
      ? '황금 아틀라스 박사'
      : level >= 5
      ? '왕실 수석 기록관'
      : level >= 3
      ? '세계사 용감한 탐험가'
      : '역사 새싹 탐험가';
  return {
    level,
    rankTitle,
    currentLevelXp,
    nextLevelXp,
    pct: Math.min(100, Math.round((currentLevelXp / nextLevelXp) * 100)),
  };
}
