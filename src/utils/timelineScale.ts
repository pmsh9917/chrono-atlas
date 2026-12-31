import { PROLOGUE_STAGES } from '../data/prologue';

/**
 * Non-linear timeline slider mapping (0..1000):
 *  - 0..140   : Creation Prologue (5 stages: 천지창조 -> 에덴 -> 대홍수 -> 바벨탑 -> 고대 국가 탄생)
 *  - 140..280 : BC 3000 ~ BC 500  (Ancient Civilizations & Gojoseon)
 *  - 280..440 : BC 500  ~ AD 500  (Classical Empires & Three Kingdoms)
 *  - 440..600 : AD 500  ~ AD 1400 (Medieval, Balhae, Goryeo, Mongols)
 *  - 600..740 : AD 1400 ~ AD 1800 (Age of Discovery & Joseon)
 *  - 740..860 : AD 1800 ~ AD 1914 (Industrialization & Opening of Korea)
 *  - 860..1000: AD 1914 ~ AD 2026 (World Wars, Cold War, Modern & 2026)
 *
 * This makes every single historical era comfortable to explore and scrub smoothly!
 */

const SEGMENTS: { p0: number; p1: number; y0: number; y1: number }[] = [
  { p0: 140, p1: 280, y0: -3000, y1: -500 },
  { p0: 280, p1: 440, y0: -500, y1: 500 },
  { p0: 440, p1: 600, y0: 500, y1: 1400 },
  { p0: 600, p1: 740, y0: 1400, y1: 1800 },
  { p0: 740, p1: 860, y0: 1800, y1: 1914 },
  { p0: 860, p1: 1000, y0: 1914, y1: 2026 },
];

export const PROLOGUE_SLIDER_MAX = 140;
export const SLIDER_MAX = 1000;
/** 역사 구간의 첫 해. 이보다 이른 사건으로 이동하면 이 해로 잘려 ←가 제자리에 멈춘다 */
export const TIMELINE_START_YEAR = -3000;

export type TimelinePosition =
  | { mode: 'prologue'; stageIndex: number; sliderPos: number }
  | { mode: 'history'; year: number; sliderPos: number };

export function sliderToPosition(pos: number): TimelinePosition {
  const clamped = Math.max(0, Math.min(SLIDER_MAX, pos));
  if (clamped < PROLOGUE_SLIDER_MAX) {
    const ratio = clamped / PROLOGUE_SLIDER_MAX;
    const stageIndex = Math.min(
      PROLOGUE_STAGES.length - 1,
      Math.floor(ratio * PROLOGUE_STAGES.length)
    );
    return { mode: 'prologue', stageIndex, sliderPos: clamped };
  }

  for (const seg of SEGMENTS) {
    if (clamped <= seg.p1) {
      const t = (clamped - seg.p0) / (seg.p1 - seg.p0);
      const rawYear = seg.y0 + t * (seg.y1 - seg.y0);
      const year = Math.round(rawYear);
      return { mode: 'history', year: year === 0 ? 1 : year, sliderPos: clamped };
    }
  }
  return { mode: 'history', year: 2026, sliderPos: SLIDER_MAX };
}

export function yearToSlider(year: number): number {
  const clamped = Math.max(-3000, Math.min(2026, year));
  for (const seg of SEGMENTS) {
    if (clamped <= seg.y1) {
      const t = (clamped - seg.y0) / (seg.y1 - seg.y0);
      return seg.p0 + t * (seg.p1 - seg.p0);
    }
  }
  return SLIDER_MAX;
}

export function prologueStageToSlider(stageIndex: number): number {
  const idx = Math.max(0, Math.min(PROLOGUE_STAGES.length - 1, stageIndex));
  return ((idx + 0.5) / PROLOGUE_STAGES.length) * PROLOGUE_SLIDER_MAX;
}

/**
 * Returns smooth slider units per second at 1x speed so playback feels unhurried,
 * cinematic, and easy to follow across both ancient and modern eras.
 */
export function getPlaybackUnitsPerSecond(sliderPos: number): number {
  if (sliderPos < PROLOGUE_SLIDER_MAX) {
    // ~4.5 seconds per prologue stage at 1x
    return PROLOGUE_SLIDER_MAX / (PROLOGUE_STAGES.length * 4.5);
  }
  // Full 5,000-year civilization sweep in ~95 seconds at 1x speed (user can speed up/slow down 0.25x..10x)
  return 9.2;
}
