import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Search, Settings, Globe2, Sparkles, X, MapPin, PanelRight, Trophy } from 'lucide-react';
import type {
  HistoricalEvent,
  RegionId,
  PrologueStage,
  WorldviewMode,
  EduLevel,
  PlayerProgress,
} from '../types/history';
import { getEventsByWorldview, REGION_META, formatYear, CATEGORY_META } from '../data/events';
import { EDU_LEVEL_META } from '../utils/eduFormatter';
import { getLevelInfo } from '../services/progressService';

interface TopHudProps {
  mode: 'prologue' | 'history';
  prologueStage: PrologueStage | null;
  currentYear: number;
  selectedMonth: number | null;
  snapshotYear: number | null;
  scope: 'all' | 'korea' | 'world';
  worldview: WorldviewMode;
  eduLevel: EduLevel;
  progress: PlayerProgress;
  onScopeChange: (s: 'all' | 'korea' | 'world') => void;
  onWorldviewChange: (w: WorldviewMode) => void;
  onEduLevelChange: (l: EduLevel) => void;
  onFocusRegion: (region: RegionId) => void;
  onSelectSearchEvent: (ev: HistoricalEvent) => void;
  onOpenGameHub: () => void;
  hasGeminiKey: boolean;
  onOpenSettings: () => void;
  drawerOpen: boolean;
  onToggleDrawer: () => void;
}

const QUICK_REGIONS: RegionId[] = ['global', 'korea', 'east_asia', 'europe', 'middle_east', 'americas'];

export const TopHud: React.FC<TopHudProps> = ({
  mode,
  prologueStage,
  currentYear,
  selectedMonth,
  snapshotYear,
  scope,
  worldview,
  eduLevel,
  progress,
  onScopeChange,
  onWorldviewChange,
  onEduLevelChange,
  onFocusRegion,
  onSelectSearchEvent,
  onOpenGameHub,
  hasGeminiKey,
  onOpenSettings,
  drawerOpen,
  onToggleDrawer,
}) => {
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const worldviewEvents = useMemo(() => getEventsByWorldview(worldview), [worldview]);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return worldviewEvents
      .filter((e) => {
        return (
          e.title.toLowerCase().includes(q) ||
          e.titleEn.toLowerCase().includes(q) ||
          e.locationName.toLowerCase().includes(q) ||
          (e.polity && e.polity.toLowerCase().includes(q)) ||
          String(Math.abs(e.year)).includes(q) ||
          e.keywords.some((k) => k.toLowerCase().includes(q))
        );
      })
      .slice(0, 12);
  }, [query, worldviewEvents]);

  const levelInfo = getLevelInfo(progress.xp);

  return (
    <header className="pointer-events-none fixed top-0 left-0 right-0 z-30 p-2.5 md:p-3.5 flex flex-wrap items-start justify-between gap-2">
      {/* Left: Brand + Current Luminous Date Readout */}
      <div className="pointer-events-auto flex items-center gap-2">
        <div className="atlas-glass rounded-2xl px-3.5 py-2 flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-cyan-500/30 via-blue-600/30 to-purple-600/30 border border-cyan-400/30 flex items-center justify-center shadow-inner shrink-0">
            <Globe2 className="w-4 h-4 text-cyan-300" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display text-xs font-bold tracking-wider text-cyan-300 uppercase">
                CHRONO ATLAS
              </span>
              <span className="hidden sm:inline-block text-[10px] px-1.5 py-0.5 rounded-full bg-slate-800/90 text-slate-300 border border-slate-700/70">
                {worldviewEvents.length}개 사건
              </span>
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-base md:text-xl font-extrabold tracking-tight text-white font-mono-num">
                {mode === 'prologue' && prologueStage
                  ? prologueStage.timeLabel
                  : formatYear(currentYear, selectedMonth)}
              </span>
              {mode === 'history' && snapshotYear !== null && (
                <span
                  className="hidden 2xl:inline-block text-[10px] text-slate-400 font-mono-num"
                  title="현재 표시 중인 역사 국경선 기준 연도"
                >
                  국경선 {snapshotYear < 0 ? `BC ${Math.abs(snapshotYear)}` : `AD ${snapshotYear}`}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Center: Search + Mode Toggles + Region Focus */}
      <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 flex-1 justify-center max-w-4xl">
        {/* Global Search */}
        <div ref={searchBoxRef} className="relative min-w-[185px] flex-1 max-w-[260px]">
          <div className="atlas-glass rounded-xl px-2.5 py-1.5 flex items-center gap-1.5 focus-within:border-cyan-400/60 transition">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              id="atlas-global-search"
              name="atlas-global-search"
              type="text"
              value={query}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing && searchResults.length > 0) {
                  e.preventDefault();
                  onSelectSearchEvent(searchResults[0]);
                  setSearchOpen(false);
                  setQuery('');
                } else if (e.key === 'Escape') {
                  setSearchOpen(false);
                }
              }}
              placeholder="사건·인물·연도 검색 (이순신, 1919)"
              className="w-full bg-transparent text-xs text-slate-100 placeholder-slate-400 focus:outline-none"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                className="text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {searchOpen && query.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-[calc(100%+6px)] atlas-glass rounded-xl p-1.5 max-h-80 overflow-y-auto shadow-2xl border border-cyan-500/25 z-50">
              {searchResults.length === 0 ? (
                <div className="px-3 py-4 text-xs text-slate-400 text-center">
                  일치하는 역사 사건이 없습니다.
                </div>
              ) : (
                searchResults.map((ev) => (
                  <button
                    key={ev.id}
                    onClick={() => {
                      onSelectSearchEvent(ev);
                      setSearchOpen(false);
                      setQuery('');
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-cyan-500/15 transition flex items-start gap-2 cursor-pointer"
                  >
                    <span
                      className="w-2 h-2 rounded-full mt-1.5 shrink-0"
                      style={{ backgroundColor: CATEGORY_META[ev.category].color }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-slate-100 truncate">
                        {ev.region === 'korea' ? '🇰🇷 ' : ''}
                        {ev.title}
                      </div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <span className="font-mono-num text-cyan-300">
                          {formatYear(ev.year, ev.month)}
                        </span>
                        <span>·</span>
                        <span className="truncate flex items-center gap-0.5">
                          <MapPin className="w-2.5 h-2.5" />
                          {ev.locationName}
                        </span>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Worldview Mode Toggle: 교과서 모드 vs 창조·성경사 모드 */}
        <div
          className="atlas-glass rounded-xl p-0.5 flex items-center text-[11px] font-bold"
          title="교육과정/세계관 모드 전환"
        >
          <button
            onClick={() => onWorldviewChange('textbook')}
            className={`px-2 py-1.5 rounded-lg transition cursor-pointer ${
              worldview === 'textbook'
                ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            📖 교과서
          </button>
          <button
            onClick={() => onWorldviewChange('creation')}
            className={`px-2 py-1.5 rounded-lg transition cursor-pointer ${
              worldview === 'creation'
                ? 'bg-amber-500/25 text-amber-200 border border-amber-400/40'
                : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            ✨ 창조·성경사
          </button>
        </div>

        {/* Age/Level Selector: 초등 / 중등·한능검 / 심화 */}
        <div
          className="atlas-glass rounded-xl p-0.5 flex items-center text-[11px] font-bold"
          title="연령별 난이도 전환 (초등 쉬운말+음성 / 중등·한능검 사료+핵심 / 일반 심화)"
        >
          {(['elementary', 'middle', 'general'] as EduLevel[]).map((lvl) => (
            <button
              key={lvl}
              onClick={() => onEduLevelChange(lvl)}
              className={`px-2 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1 ${
                eduLevel === lvl
                  ? lvl === 'elementary'
                    ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                    : lvl === 'middle'
                    ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40'
                    : 'bg-purple-500/25 text-purple-200 border border-purple-400/40'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              <span>{EDU_LEVEL_META[lvl].badge}</span>
              <span className="hidden sm:inline">{EDU_LEVEL_META[lvl].shortLabel}</span>
            </button>
          ))}
        </div>

        {/* Region Focus Bar (Desktop XL) */}
        <div className="hidden 2xl:flex items-center gap-0.5 atlas-glass rounded-xl p-0.5">
          {QUICK_REGIONS.map((rid) => (
            <button
              key={rid}
              onClick={() => onFocusRegion(rid)}
              className={`px-2 py-1.5 rounded-lg text-[11px] font-medium transition cursor-pointer flex items-center gap-1 ${
                rid === 'korea'
                  ? 'bg-amber-500/15 text-amber-200 border border-amber-400/30 hover:bg-amber-500/25'
                  : 'text-slate-300 hover:bg-slate-700/60 hover:text-white'
              }`}
              title={`${REGION_META[rid].label} 지역으로 이동`}
            >
              <span>{REGION_META[rid].badge}</span>
              <span>{rid === 'korea' ? '한반도' : REGION_META[rid].label.split('·')[0]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Right: Game Quest/Quiz Hub + Scope + AI Settings + Drawer Toggle */}
      <div className="pointer-events-auto flex items-center gap-1.5">
        <button
          onClick={onOpenGameHub}
          className="atlas-glass rounded-xl px-3 py-1.5 flex items-center gap-1.5 text-xs font-extrabold bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-cyan-500/20 border border-amber-400/45 text-amber-200 hover:from-amber-500/30 hover:to-cyan-500/30 transition cursor-pointer shadow-lg"
          title="지도 탐험 미션 · 퀴즈 아레나 · 역사 인물 도감"
        >
          <Trophy className="w-3.5 h-3.5 text-amber-300" />
          <span>탐험·퀴즈</span>
          <span className="px-1.5 py-0.2 rounded-full bg-slate-950/70 text-[10px] font-mono-num text-cyan-300">
            Lv.{levelInfo.level}
          </span>
        </button>

        <div className="hidden lg:flex atlas-glass rounded-xl p-0.5 items-center text-[11px] font-medium">
          {(
            [
              { id: 'all', label: '전체' },
              { id: 'korea', label: '🇰🇷 한국' },
              { id: 'world', label: '🌍 세계' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => onScopeChange(item.id)}
              className={`px-2 py-1.5 rounded-lg transition cursor-pointer ${
                scope === item.id
                  ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          onClick={onOpenSettings}
          className={`atlas-glass rounded-xl px-2.5 py-1.5 flex items-center gap-1 text-xs font-medium transition cursor-pointer ${
            hasGeminiKey
              ? 'border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/15'
              : 'text-slate-200 hover:border-cyan-400/40 hover:text-cyan-200'
          }`}
          title="AI 역사 선생님 서버 / Gemini API 키 설정 및 단축키"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <Settings className="w-3.5 h-3.5 opacity-80" />
        </button>

        <button
          onClick={onToggleDrawer}
          className={`atlas-glass rounded-xl p-2 transition cursor-pointer ${
            drawerOpen ? 'text-cyan-300 border-cyan-400/40' : 'text-slate-300 hover:text-white'
          }`}
          title="우측 역사 패널 열기/닫기"
        >
          <PanelRight className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
