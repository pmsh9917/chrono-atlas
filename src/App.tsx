import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import type { FeatureCollection } from 'geojson';
import type {
  HistoricalEvent,
  EventCategory,
  RegionId,
  MapSnapshotMeta,
  ClickedLocationContext,
} from './types/history';
import { PROLOGUE_STAGES } from './data/prologue';
import {
  ALL_EVENTS,
  REGION_META,
  CATEGORY_META,
  getEventsForTime,
  getEventsNearLocation,
} from './data/events';
import { resolvePolityDisplay } from './data/polities';
import {
  loadManifest,
  loadBaseLand,
  pickSnapshotForYear,
  loadSnapshot,
  prefetchAdjacentSnapshots,
  findPolityAtPoint,
  type PolityFeature,
  type PolityFeatureCollection,
} from './services/mapLoader';
import { getStoredGeminiKey } from './services/geminiService';
import {
  SLIDER_MAX,
  sliderToPosition,
  yearToSlider,
  prologueStageToSlider,
  getPlaybackUnitsPerSecond,
} from './utils/timelineScale';
import { WorldAtlasMap, type CameraTarget } from './components/WorldAtlasMap';
import { TopHud } from './components/TopHud';
import { TimelineDock } from './components/TimelineDock';
import { InspectorDrawer, type DrawerMode } from './components/InspectorDrawer';
import { SettingsModal } from './components/SettingsModal';

const CATEGORY_LIST: (EventCategory | 'all')[] = [
  'all',
  'empire',
  'war',
  'politics',
  'culture',
  'science',
  'economy',
];

export function App() {
  // Timeline state: start at Prologue Stage 0 (Big Bang — 세상의 시작!)
  const [sliderPos, setSliderPos] = useState<number>(8);
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1);

  // Filters
  const [scope, setScope] = useState<'all' | 'korea' | 'world'>('all');
  const [categoryFilter, setCategoryFilter] = useState<EventCategory | 'all'>('all');

  // Map data state
  const [manifest, setManifest] = useState<MapSnapshotMeta[]>([]);
  const [baseLand, setBaseLand] = useState<FeatureCollection | null>(null);
  const [currentSnapshotMeta, setCurrentSnapshotMeta] = useState<MapSnapshotMeta | null>(null);
  const [polities, setPolities] = useState<PolityFeatureCollection | null>(null);

  // Selection & Drawer state
  const [drawerOpen, setDrawerOpen] = useState<boolean>(true);
  const [drawerMode, setDrawerMode] = useState<DrawerMode>('prologue');
  const [selectedEvent, setSelectedEvent] = useState<HistoricalEvent | null>(null);
  const [clickedLocation, setClickedLocation] = useState<ClickedLocationContext | null>(null);
  const [clickedCoord, setClickedCoord] = useState<{ lng: number; lat: number } | null>(null);
  const [cameraTarget, setCameraTarget] = useState<CameraTarget | null>(null);

  // Gemini Settings
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [hasGeminiKey, setHasGeminiKey] = useState<boolean>(() => getStoredGeminiKey().length > 0);

  // Derived timeline position
  const timelinePos = useMemo(() => sliderToPosition(sliderPos), [sliderPos]);
  const mode = timelinePos.mode;
  const prologueStageIndex = mode === 'prologue' ? timelinePos.stageIndex : 0;
  const prologueStage = mode === 'prologue' ? PROLOGUE_STAGES[prologueStageIndex] : null;
  const currentYear = mode === 'history' ? timelinePos.year : -10000;

  // Load manifest + Natural Earth 50m base land on mount
  useEffect(() => {
    loadManifest().then(setManifest).catch(console.error);
    loadBaseLand().then(setBaseLand).catch(console.error);
  }, []);

  // Load matching historical border TopoJSON whenever snapshot target changes
  useEffect(() => {
    if (mode !== 'history' || manifest.length === 0) return;
    const target = pickSnapshotForYear(manifest, currentYear);
    if (!target) return;
    if (currentSnapshotMeta?.file === target.file && polities) return;

    let cancelled = false;
    loadSnapshot(target)
      .then((fc) => {
        if (cancelled) return;
        setCurrentSnapshotMeta(target);
        setPolities(fc);
        prefetchAdjacentSnapshots(manifest, target);
      })
      .catch(console.error);

    return () => {
      cancelled = true;
    };
  }, [mode, currentYear, manifest, currentSnapshotMeta?.file, polities]);

  // Auto-switch drawer between prologue and history feed when crossing boundary
  const prevModeRef = useRef(mode);
  useEffect(() => {
    if (prevModeRef.current !== mode) {
      if (mode === 'prologue') {
        setDrawerMode('prologue');
      } else if (drawerMode === 'prologue') {
        setDrawerMode('feed');
      }
      prevModeRef.current = mode;
    }
  }, [mode, drawerMode]);

  // Smooth Time Playback Engine
  const speedRef = useRef(speed);
  speedRef.current = speed;

  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;

      setSliderPos((prev) => {
        const rate = getPlaybackUnitsPerSecond(prev) * speedRef.current;
        const next = prev + rate * dt;
        if (next >= SLIDER_MAX) {
          setIsPlaying(false);
          return SLIDER_MAX;
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying]);

  // Active events for current year/month
  const activeEvents = useMemo(() => {
    if (mode !== 'history') return [];
    return getEventsForTime(currentYear, selectedMonth, scope, categoryFilter);
  }, [mode, currentYear, selectedMonth, scope, categoryFilter]);

  const flyTo = useCallback((lng: number, lat: number, zoom: number) => {
    setCameraTarget({ lng, lat, zoom, nonce: Date.now() + Math.random() });
  }, []);

  const handleFocusRegion = useCallback(
    (region: RegionId) => {
      const meta = REGION_META[region];
      flyTo(meta.center[0], meta.center[1], meta.zoom);
    },
    [flyTo]
  );

  const handleSliderChange = useCallback((pos: number) => {
    setSelectedMonth(null);
    setSliderPos(pos);
  }, []);

  // Re-resolve clicked location's polity dynamically when the user scrubs time while inspecting a location
  useEffect(() => {
    if (mode !== 'history' || drawerMode !== 'location' || !clickedCoord || !polities) return;
    const hit = findPolityAtPoint(polities, clickedCoord.lng, clickedCoord.lat);
    const rawName = hit?.properties?.n || null;
    const resolved = rawName ? resolvePolityDisplay(rawName, currentYear) : null;
    const isNearKorea =
      clickedCoord.lat >= 33 && clickedCoord.lat <= 43 && clickedCoord.lng >= 124 && clickedCoord.lng <= 131;
    const radiusKm = isNearKorea ? 620 : 1250;
    const locationTimeline = getEventsNearLocation(clickedCoord.lat, clickedCoord.lng, radiusKm);
    const nearbyEventsAtTime = locationTimeline.filter(
      (e) => Math.abs(e.year - currentYear) <= (currentYear < 1500 ? 120 : 35)
    );

    setClickedLocation({
      lng: clickedCoord.lng,
      lat: clickedCoord.lat,
      polityRawName: rawName,
      polityNameKo: resolved?.nameKo || null,
      polityInfo: resolved?.info || null,
      subjectTo: hit?.properties?.s || null,
      partOf: hit?.properties?.p || null,
      nearbyEventsAtTime,
      locationTimeline,
    });
  }, [mode, drawerMode, clickedCoord, polities, currentYear]);

  const handleJumpToYearMonth = useCallback((year: number, month: number | null) => {
    setIsPlaying(false);
    setSelectedMonth(month);
    setSliderPos(yearToSlider(year));
    setClickedCoord(null);
    setClickedLocation(null);
    setSelectedEvent(null);
    setDrawerMode('feed');
    setDrawerOpen(true);
  }, []);

  const handleJumpToPrologueStage = useCallback((stageIdx: number) => {
    setIsPlaying(false);
    setSelectedMonth(null);
    setSliderPos(prologueStageToSlider(stageIdx));
    setDrawerMode('prologue');
    setDrawerOpen(true);
  }, []);

  const handleSelectEvent = useCallback(
    (ev: HistoricalEvent, jumpTime = false) => {
      setIsPlaying(false);
      if (jumpTime) {
        setSliderPos(yearToSlider(ev.year));
        setSelectedMonth(ev.month ?? null);
      }
      setSelectedEvent(ev);
      setClickedCoord({ lng: ev.lng, lat: ev.lat });
      setDrawerMode('event');
      setDrawerOpen(true);
      flyTo(ev.lng, ev.lat, ev.region === 'korea' ? 6.5 : 3.6);
    },
    [flyTo]
  );

  const handleMapLocationClick = useCallback(
    (lng: number, lat: number, polity: PolityFeature | null) => {
      // Pause time so user can calmly explore "that place at that time"
      setIsPlaying(false);
      setClickedCoord({ lng, lat });

      if (mode === 'prologue') {
        setDrawerMode('prologue');
        setDrawerOpen(true);
        return;
      }

      const rawName = polity?.properties?.n || null;
      const resolved = rawName ? resolvePolityDisplay(rawName, currentYear) : null;

      // Radius adapts: tighter around Korea/Europe, broader on large continents
      const isNearKorea = lat >= 33 && lat <= 43 && lng >= 124 && lng <= 131;
      const radiusKm = isNearKorea ? 620 : 1250;

      const locationTimeline = getEventsNearLocation(lat, lng, radiusKm);
      const nearbyEventsAtTime = locationTimeline.filter(
        (e) => Math.abs(e.year - currentYear) <= (currentYear < 1500 ? 120 : 35)
      );

      setClickedLocation({
        lng,
        lat,
        polityRawName: rawName,
        polityNameKo: resolved?.nameKo || null,
        polityInfo: resolved?.info || null,
        subjectTo: polity?.properties?.s || null,
        partOf: polity?.properties?.p || null,
        nearbyEventsAtTime,
        locationTimeline,
      });
      setSelectedEvent(null);
      setDrawerMode('location');
      setDrawerOpen(true);
    },
    [mode, currentYear]
  );

  const handleStepTime = useCallback(
    (direction: -1 | 1) => {
      setIsPlaying(false);
      if (mode === 'prologue') {
        const nextStage = prologueStageIndex + direction;
        if (nextStage < 0) return;
        if (nextStage >= PROLOGUE_STAGES.length) {
          setSliderPos(yearToSlider(-3000));
          setDrawerMode('feed');
        } else {
          setSliderPos(prologueStageToSlider(nextStage));
        }
        return;
      }

      // If month filter is active, step month-by-month!
      if (selectedMonth !== null) {
        let nextM = selectedMonth + direction;
        let nextY = currentYear;
        if (nextM > 12) {
          nextM = 1;
          nextY = Math.min(2026, nextY + 1);
        } else if (nextM < 1) {
          nextM = 12;
          nextY = Math.max(-3000, nextY - 1);
        }
        if (nextY === 0) nextY = direction > 0 ? 1 : -1;
        setSelectedMonth(nextM);
        setSliderPos(yearToSlider(nextY));
        return;
      }

      // Otherwise jump to next/previous historical event in chronological order
      if (direction > 0) {
        const nextEv = ALL_EVENTS.find((e) => e.year > currentYear);
        if (nextEv) {
          setSliderPos(yearToSlider(nextEv.year));
        } else {
          setSliderPos(SLIDER_MAX);
        }
      } else {
        const prevEv = [...ALL_EVENTS].reverse().find((e) => e.year < currentYear);
        if (prevEv) {
          setSliderPos(yearToSlider(prevEv.year));
        } else {
          setSliderPos(prologueStageToSlider(PROLOGUE_STAGES.length - 1));
        }
      }
    },
    [mode, prologueStageIndex, selectedMonth, currentYear]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleStepTime(1);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handleStepTime(-1);
      } else if (e.key.toLowerCase() === 'k') {
        handleFocusRegion('korea');
      } else if (e.key.toLowerCase() === 'g') {
        handleFocusRegion('global');
      } else if (e.code === 'Escape') {
        if (settingsOpen) setSettingsOpen(false);
        else setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleStepTime, handleFocusRegion, settingsOpen]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#050811] text-slate-100">
      {/* Interactive Full-Viewport Dark Modern Atlas Map */}
      <WorldAtlasMap
        mode={mode}
        prologueStage={prologueStage}
        currentYear={currentYear}
        baseLand={baseLand}
        polities={polities}
        activeEvents={activeEvents}
        selectedEventId={selectedEvent?.id || null}
        selectedPolityName={clickedLocation?.polityRawName || null}
        clickedCoord={clickedCoord}
        cameraTarget={cameraTarget}
        onSelectEvent={(ev) => handleSelectEvent(ev, false)}
        onMapLocationClick={handleMapLocationClick}
        onProloguePointClick={() => {
          setDrawerMode('prologue');
          setDrawerOpen(true);
        }}
      />

      {/* Top Floating HUD */}
      <TopHud
        mode={mode}
        prologueStage={prologueStage}
        currentYear={currentYear}
        selectedMonth={selectedMonth}
        snapshotYear={currentSnapshotMeta?.year ?? null}
        scope={scope}
        onScopeChange={setScope}
        onFocusRegion={handleFocusRegion}
        onSelectSearchEvent={(ev) => handleSelectEvent(ev, true)}
        hasGeminiKey={hasGeminiKey}
        onOpenSettings={() => setSettingsOpen(true)}
        drawerOpen={drawerOpen}
        onToggleDrawer={() => setDrawerOpen((o) => !o)}
      />

      {/* Compact Floating Category Filter Pills (History Mode, Top-Left) */}
      {mode === 'history' && (
        <div className="fixed left-4 top-[82px] z-20 hidden md:flex items-center gap-1 atlas-glass-soft rounded-xl p-1">
          {CATEGORY_LIST.map((cat) => {
            const active = categoryFilter === cat;
            const meta = cat === 'all' ? null : CATEGORY_META[cat];
            return (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-2 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer flex items-center gap-1 ${
                  active
                    ? 'bg-slate-800 text-white border border-cyan-400/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {meta && (
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: meta.color }}
                  />
                )}
                <span>{meta ? meta.label : '전체 분야'}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Right Sliding Inspector Drawer */}
      <InspectorDrawer
        open={drawerOpen}
        drawerMode={drawerMode}
        currentYear={currentYear}
        selectedMonth={selectedMonth}
        prologueStage={prologueStage}
        activeEvents={activeEvents}
        selectedEvent={selectedEvent}
        clickedLocation={clickedLocation}
        hasGeminiKey={hasGeminiKey}
        onClose={() => setDrawerOpen(false)}
        onSwitchToFeed={() => setDrawerMode('feed')}
        onSelectEvent={handleSelectEvent}
        onOpenSettings={() => setSettingsOpen(true)}
        onNextPrologue={() => handleJumpToPrologueStage(prologueStageIndex + 1)}
        onEnterHistory={() => {
          setSliderPos(yearToSlider(-2333));
          setDrawerMode('feed');
          handleFocusRegion('korea');
        }}
      />

      {/* Bottom Master Timeline Dock */}
      <TimelineDock
        sliderPos={sliderPos}
        mode={mode}
        prologueStageIndex={prologueStageIndex}
        currentYear={currentYear}
        selectedMonth={selectedMonth}
        isPlaying={isPlaying}
        speed={speed}
        onTogglePlay={() => setIsPlaying((p) => !p)}
        onSpeedChange={setSpeed}
        onSliderChange={handleSliderChange}
        onJumpToYearMonth={handleJumpToYearMonth}
        onJumpToPrologueStage={handleJumpToPrologueStage}
        onStepTime={handleStepTime}
      />

      {/* Gemini API & Shortcuts Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onKeyUpdated={setHasGeminiKey}
      />
    </div>
  );
}

export default App;
