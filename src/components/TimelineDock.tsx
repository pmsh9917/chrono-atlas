import React, { useState, useEffect, useMemo } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Calendar,
  Gauge,
  Sparkles,
} from 'lucide-react';
import type { WorldviewMode } from '../types/history';
import { getEraBands, getPrologueStages } from '../data/prologue';
import {
  SLIDER_MAX,
  PROLOGUE_SLIDER_MAX,
  yearToSlider,
  prologueStageToSlider,
} from '../utils/timelineScale';

interface TimelineDockProps {
  sliderPos: number;
  mode: 'prologue' | 'history';
  worldview: WorldviewMode;
  prologueStageIndex: number;
  currentYear: number;
  selectedMonth: number | null;
  isPlaying: boolean;
  speed: number;
  onTogglePlay: () => void;
  onSpeedChange: (speed: number) => void;
  onSliderChange: (pos: number) => void;
  onJumpToYearMonth: (year: number, month: number | null) => void;
  onJumpToPrologueStage: (stageIdx: number) => void;
  onStepTime: (direction: -1 | 1) => void;
}

const SPEEDS = [0.25, 0.5, 1, 2, 5, 10];

export const TimelineDock: React.FC<TimelineDockProps> = ({
  sliderPos,
  mode,
  worldview,
  prologueStageIndex,
  currentYear,
  selectedMonth,
  isPlaying,
  speed,
  onTogglePlay,
  onSpeedChange,
  onSliderChange,
  onJumpToYearMonth,
  onJumpToPrologueStage,
  onStepTime,
}) => {
  const [eraSign, setEraSign] = useState<'BC' | 'AD'>(currentYear < 0 ? 'BC' : 'AD');
  const [yearInput, setYearInput] = useState<string>(String(Math.abs(currentYear)));

  const eraBands = useMemo(() => getEraBands(worldview), [worldview]);
  const prologueStages = useMemo(() => getPrologueStages(worldview), [worldview]);

  useEffect(() => {
    if (mode === 'history') {
      setEraSign(currentYear < 0 ? 'BC' : 'AD');
      setYearInput(String(Math.abs(currentYear)));
    }
  }, [currentYear, mode]);

  const applyYearSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(yearInput.replace(/[^0-9]/g, ''), 10);
    if (Number.isNaN(parsed)) return;
    let targetYear =
      eraSign === 'BC'
        ? -Math.min(3000, Math.max(1, parsed))
        : Math.min(2026, Math.max(1, parsed));
    if (targetYear === 0) targetYear = 1;
    onJumpToYearMonth(targetYear, selectedMonth);
  };

  const handleMonthSelect = (mStr: string) => {
    const nextMonth = mStr === 'all' ? null : parseInt(mStr, 10);
    const targetYear = mode === 'prologue' ? -2333 : currentYear;
    onJumpToYearMonth(targetYear, nextMonth);
  };

  const activeEraId =
    mode === 'prologue'
      ? 'prologue'
      : eraBands.find((b) => !b.isPrologue && currentYear >= b.startYear && currentYear <= b.endYear)?.id ||
        'contemporary';

  return (
    <div className="pointer-events-none fixed bottom-0 left-0 right-0 z-30 p-2.5 md:p-3.5 flex justify-center">
      <div className="pointer-events-auto w-full max-w-6xl atlas-glass rounded-2xl px-3.5 md:px-5 py-2.5 flex flex-col gap-2">
        {/* Top Row: Play Controls + Speed + Direct Year/Month Picker */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onStepTime(-1)}
              title="이전 시점으로 이동 (←)"
              className="w-8 h-8 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition cursor-pointer"
            >
              <SkipBack className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={onTogglePlay}
              title="시간 재생 / 일시정지 (Space)"
              className={`h-9 px-4 rounded-xl font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-lg ${
                isPlaying
                  ? 'bg-amber-500/90 hover:bg-amber-400 text-slate-950 shadow-amber-500/25'
                  : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-cyan-500/25'
              }`}
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{isPlaying ? '일시정지' : '시간 흐르기'}</span>
            </button>

            <button
              onClick={() => onStepTime(1)}
              title="다음 시점으로 이동 (→)"
              className="w-8 h-8 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>

            <div className="ml-1 flex items-center gap-0.5 bg-slate-900/80 border border-slate-700/60 rounded-xl px-1.5 py-1">
              <Gauge className="w-3.5 h-3.5 text-cyan-400 hidden sm:block mr-0.5" />
              {SPEEDS.map((sp) => (
                <button
                  key={sp}
                  onClick={() => onSpeedChange(sp)}
                  className={`px-1.5 py-0.5 rounded-md text-[11px] font-mono-num transition cursor-pointer ${
                    speed === sp
                      ? 'bg-cyan-500/30 text-cyan-200 font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {sp}x
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={applyYearSubmit} className="flex items-center gap-1.5">
            <div className="flex items-center bg-slate-900/85 border border-slate-700/70 rounded-xl px-2 py-1 gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <button
                type="button"
                onClick={() => setEraSign((s) => (s === 'BC' ? 'AD' : 'BC'))}
                className={`px-1.5 py-0.5 rounded text-[11px] font-mono-num font-bold cursor-pointer transition ${
                  eraSign === 'BC'
                    ? 'bg-amber-500/25 text-amber-300'
                    : 'bg-cyan-500/25 text-cyan-200'
                }`}
                title="BC / AD 전환"
              >
                {eraSign}
              </button>
              <input
                id="atlas-year-input"
                name="atlas-year-input"
                type="text"
                inputMode="numeric"
                value={yearInput}
                onChange={(e) => setYearInput(e.target.value)}
                className="w-12 bg-transparent text-xs font-mono-num text-white text-center focus:outline-none border-b border-slate-700 focus:border-cyan-400"
                aria-label="연도 입력"
              />
              <span className="text-[11px] text-slate-400">년</span>

              <select
                id="atlas-month-select"
                name="atlas-month-select"
                value={selectedMonth === null ? 'all' : String(selectedMonth)}
                onChange={(e) => handleMonthSelect(e.target.value)}
                className="bg-slate-800/90 text-slate-100 text-[11px] rounded-lg px-1.5 py-1 border border-slate-700 focus:outline-none focus:border-cyan-400 cursor-pointer"
                aria-label="월 선택"
              >
                <option value="all">월 전체</option>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    {m}월
                  </option>
                ))}
              </select>

              <button
                type="submit"
                className="px-2 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-200 text-[11px] font-semibold transition cursor-pointer"
              >
                이동
              </button>
            </div>
          </form>
        </div>

        {/* Middle Row: Master Non-Linear Timeline Slider */}
        <div className="relative pt-1 pb-0.5">
          <div className="pointer-events-none absolute left-0 right-0 top-[11px] h-1.5 rounded-full overflow-hidden flex opacity-60">
            <div
              style={{
                width: `${(PROLOGUE_SLIDER_MAX / SLIDER_MAX) * 100}%`,
                backgroundColor: worldview === 'textbook' ? '#38bdf8' : '#fbbf24',
              }}
            />
            <div style={{ width: '14%', backgroundColor: '#f59e0b' }} />
            <div style={{ width: '16%', backgroundColor: '#ef4444' }} />
            <div style={{ width: '16%', backgroundColor: '#06b6d4' }} />
            <div style={{ width: '14%', backgroundColor: '#3b82f6' }} />
            <div style={{ width: '12%', backgroundColor: '#ec4899' }} />
            <div style={{ width: '14%', backgroundColor: '#10b981' }} />
          </div>

          <input
            type="range"
            min={0}
            max={SLIDER_MAX}
            step={0.5}
            value={sliderPos}
            onChange={(e) => onSliderChange(parseFloat(e.target.value))}
            className="atlas-slider relative z-10 w-full"
            aria-label="역사 타임라인 슬라이더"
          />

          <div className="flex justify-between text-[10px] font-mono-num text-slate-400 px-0.5 mt-0.5">
            <span className={worldview === 'textbook' ? 'text-sky-300 font-semibold' : 'text-amber-300 font-semibold'}>
              {worldview === 'textbook' ? '구석기·선사' : '천지창조'}
            </span>
            <span>BC 3000</span>
            <span>BC 500</span>
            <span>AD 500</span>
            <span>AD 1400</span>
            <span>1800</span>
            <span>1914</span>
            <span className="text-emerald-300 font-semibold">2026</span>
          </div>
        </div>

        {/* Bottom Row: Era Quick-Jump Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {eraBands.map((band) => {
            const active = activeEraId === band.id;
            return (
              <button
                key={band.id}
                onClick={() => {
                  if (band.isPrologue) {
                    onJumpToPrologueStage(0);
                  } else {
                    const jumpYear =
                      band.id === 'ancient-civ'
                        ? -2333
                        : band.id === 'classical'
                        ? 400
                        : band.id === 'medieval'
                        ? 1000
                        : band.id === 'early-modern'
                        ? 1592
                        : band.id === 'modern-empire'
                        ? 1897
                        : band.id === 'world-wars'
                        ? 1945
                        : 2026;
                    onSliderChange(yearToSlider(jumpYear));
                  }
                }}
                className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer flex items-center gap-1.5 border ${
                  active
                    ? 'bg-slate-800/95 text-white border-cyan-400/50 shadow-sm'
                    : 'bg-slate-900/50 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-600'
                }`}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: band.color }} />
                <span>{band.shortName}</span>
              </button>
            );
          })}

          {mode === 'prologue' && (
            <div className="ml-auto flex items-center gap-1 pl-2 border-l border-slate-700/60 shrink-0">
              <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
              {prologueStages.map((st, idx) => (
                <button
                  key={st.id}
                  onClick={() => onSliderChange(prologueStageToSlider(idx))}
                  className={`px-1.5 py-0.5 rounded text-[10px] whitespace-nowrap transition cursor-pointer ${
                    idx === prologueStageIndex
                      ? 'bg-amber-500/30 text-amber-200 font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {st.shortLabel}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
