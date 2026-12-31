import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Search, Settings, Globe2, Sparkles, X, MapPin, PanelRight } from 'lucide-react';
import type { HistoricalEvent, RegionId, PrologueStage } from '../types/history';
import { ALL_EVENTS, REGION_META, formatYear, CATEGORY_META } from '../data/events';

interface TopHudProps {
  mode: 'prologue' | 'history';
  prologueStage: PrologueStage | null;
  currentYear: number;
  selectedMonth: number | null;
  snapshotYear: number | null;
  scope: 'all' | 'korea' | 'world';
  onScopeChange: (s: 'all' | 'korea' | 'world') => void;
  onFocusRegion: (region: RegionId) => void;
  onSelectSearchEvent: (ev: HistoricalEvent) => void;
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
  onScopeChange,
  onFocusRegion,
  onSelectSearchEvent,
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

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return ALL_EVENTS.filter((e) => {
      return (
        e.title.toLowerCase().includes(q) ||
        e.titleEn.toLowerCase().includes(q) ||
        e.locationName.toLowerCase().includes(q) ||
        (e.polity && e.polity.toLowerCase().includes(q)) ||
        String(Math.abs(e.year)).includes(q) ||
        e.keywords.some((k) => k.toLowerCase().includes(q))
      );
    }).slice(0, 10);
  }, [query]);

  return (
    <header className="pointer-events-none fixed top-0 left-0 right-0 z-30 p-3 md:p-4 flex flex-wrap items-start justify-between gap-3">
      {/* Left: Brand + Current Luminous Date Readout */}
      <div className="pointer-events-auto flex items-center gap-3">
        <div className="atlas-glass rounded-2xl px-4 py-2.5 flex items-center gap-3.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/30 via-blue-600/30 to-purple-600/30 border border-cyan-400/30 flex items-center justify-center shadow-inner shrink-0">
            <Globe2 className="w-5 h-5 text-cyan-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-xs md:text-sm font-bold tracking-wider text-cyan-300 uppercase">
                CHRONO ATLAS
              </span>
              <span className="hidden sm:inline-block text-[10px] px-1.5 py-0.5 rounded-full bg-slate-800/90 text-slate-300 border border-slate-700/70">
                세상의 시작과 끝
              </span>
            </div>
            <div className="flex items-baseline gap-2.5 mt-0.5">
              <span className="text-lg md:text-2xl font-extrabold tracking-tight text-white font-mono-num">
                {mode === 'prologue' && prologueStage
                  ? prologueStage.timeLabel
                  : formatYear(currentYear, selectedMonth)}
              </span>
              {mode === 'history' && snapshotYear !== null && (
                <span
                  className="hidden md:inline-block text-[11px] text-slate-400 font-mono-num"
                  title="현재 표시 중인 역사 국경선 기준 연도"
                >
                  국경선 {snapshotYear < 0 ? `BC ${Math.abs(snapshotYear)}` : `AD ${snapshotYear}`} 기준
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Center: Search + Region Quick-Focus Pills */}
      <div className="pointer-events-auto flex flex-col lg:flex-row items-stretch lg:items-center gap-2 flex-1 max-w-2xl justify-center">
        {/* Global Search */}
        <div ref={searchBoxRef} className="relative flex-1 min-w-[210px] max-w-xs">
          <div className="atlas-glass rounded-xl px-3 py-2 flex items-center gap-2 focus-within:border-cyan-400/60 transition">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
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
              placeholder="사건·국가·인물·연도 검색 (예: 이순신, 1919, 로마)"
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
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-cyan-500/15 transition flex items-start gap-2.5 cursor-pointer"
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

        {/* Region Focus Bar */}
        <div className="hidden xl:flex items-center gap-1 atlas-glass rounded-xl p-1">
          {QUICK_REGIONS.map((rid) => (
            <button
              key={rid}
              onClick={() => onFocusRegion(rid)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition cursor-pointer flex items-center gap-1 ${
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

      {/* Right: Scope Filter + Gemini Settings + Drawer Toggle */}
      <div className="pointer-events-auto flex items-center gap-2">
        <div className="atlas-glass rounded-xl p-1 flex items-center text-[11px] font-medium">
          {(
            [
              { id: 'all', label: '전체' },
              { id: 'korea', label: '🇰🇷 한국사' },
              { id: 'world', label: '🌍 세계사' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => onScopeChange(item.id)}
              className={`px-2.5 py-1.5 rounded-lg transition cursor-pointer ${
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
          className={`atlas-glass rounded-xl px-3 py-2 flex items-center gap-1.5 text-xs font-medium transition cursor-pointer ${
            hasGeminiKey
              ? 'border-emerald-400/40 text-emerald-300 hover:bg-emerald-500/15'
              : 'text-slate-200 hover:border-cyan-400/40 hover:text-cyan-200'
          }`}
          title="Gemini AI 연동 설정 및 단축키"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{hasGeminiKey ? 'Gemini 연결됨' : 'AI 설정'}</span>
          <Settings className="w-3.5 h-3.5 opacity-70" />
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
