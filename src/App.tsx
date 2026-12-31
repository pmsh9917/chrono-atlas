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
import { HISTORICAL_ACTIONS } from './data/historicalActions';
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
  loadHighResLand,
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
  TIMELINE_START_YEAR,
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

// 폰에서는 정보창이 지도 전체를 덮으므로, 연도 이동만으로는 저절로 열지 않는다
const isWideScreen = () => window.innerWidth >= 768;

export function App() {
  // Start at Creation Prologue Stage 0 (천지창조)
  const [sliderPos, setSliderPos] = useState<number>(8);
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1);

  // Filters
  const [scope, setScope] = useState<'all' | 'korea' | 'world'>('all');
  const [categoryFilter, setCategoryFilter] = useState<EventCategory | 'all'>('all');

  // Map data state (50m fast initial + 10m ultra-sharp zoom-in upgrade!)
  const [manifest, setManifest] = useState<MapSnapshotMeta[]>([]);
  const [baseLand, setBaseLand] = useState<FeatureCollection | null>(null);
  const [highResLand, setHighResLand] = useState<FeatureCollection | null>(null);
  const [currentSnapshotMeta, setCurrentSnapshotMeta] = useState<MapSnapshotMeta | null>(null);
  const [polities, setPolities] = useState<PolityFeatureCollection | null>(null);

  // Selection & Drawer state
  const [drawerOpen, setDrawerOpen] = useState<boolean>(isWideScreen);
  const [drawerMode, setDrawerMode] = useState<DrawerMode>('prologue');
  const [selectedEvent, setSelectedEvent] = useState<HistoricalEvent | null>(null);
  const [clickedLocation, setClickedLocation] = useState<ClickedLocationContext | null>(null);
  const [clickedCoord, setClickedCoord] = useState<{ lng: number; lat: number } | null>(null);
  const [cameraTarget, setCameraTarget] = useState<CameraTarget | null>(null);

  // Gemini Settings
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [hasGeminiKey, setHasGeminiKey] = useState<boolean>(() => getStoredGeminiKey().length > 0);

  const timelinePos = useMemo(() => sliderToPosition(sliderPos), [sliderPos]);
  const mode = timelinePos.mode;
  const prologueStageIndex = mode === 'prologue' ? timelinePos.stageIndex : 0;
  const prologueStage = mode === 'prologue' ? PROLOGUE_STAGES[prologueStageIndex] : null;
  const currentYear = mode === 'history' ? timelinePos.year : -10000;

  // Load manifest + 50m base land immediately, then preload 10m ultra-high-res land cleanly in background
  useEffect(() => {
    loadManifest().then(setManifest).catch(console.error);
    loadBaseLand()
      .then((land) => {
        setBaseLand(land);
        // Preload ultra-high-res 1:10M coastlines smoothly after initial paint
        setTimeout(() => {
          loadHighResLand().then(setHighResLand).catch(() => {});
        }, 1200);
      })
      .catch(console.error);
  }, []);

  const handleZoomChange = useCallback(
    (k: number) => {
      if (k >= 2.2 && !highResLand) {
        loadHighResLand().then(setHighResLand).catch(() => {});
      }
    },
    [highResLand]
  );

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
      const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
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

  // Active animated historical actions (wars, invasions, revolutions, collapses, voyages)
  const activeActions = useMemo(() => {
    if (mode !== 'history') return [];
    const margin = currentYear < 1500 ? 8 : currentYear < 1900 ? 2 : 1;
    return HISTORICAL_ACTIONS.filter(
      (a) => currentYear >= a.startYear - margin && currentYear <= a.endYear + margin
    );
  }, [mode, currentYear]);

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

  // Re-resolve clicked location's polity & time-synced events dynamically whenever user moves time!
  useEffect(() => {
    if (mode !== 'history' || drawerMode !== 'location' || !clickedCoord || !polities) return;
    const hit = findPolityAtPoint(polities, clickedCoord.lng, clickedCoord.lat);
    const rawName = hit?.properties?.n || null;
    const resolved = rawName ? resolvePolityDisplay(rawName, currentYear) : null;
    const isNearKorea =
      clickedCoord.lat >= 33 && clickedCoord.lat <= 43 && clickedCoord.lng >= 124 && clickedCoord.lng <= 131;
    const radiusKm = isNearKorea ? 680 : 1450;
    const locationTimeline = getEventsNearLocation(clickedCoord.lat, clickedCoord.lng, radiusKm);
    const timeWin = currentYear < 0 ? 180 : currentYear < 1500 ? 100 : currentYear < 1900 ? 35 : 10;
    const nearbyEventsAtTime = locationTimeline
      .filter((e) => Math.abs(e.year - currentYear) <= timeWin)
      .sort((a, b) => Math.abs(a.year - currentYear) - Math.abs(b.year - currentYear));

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
    if (isWideScreen()) setDrawerOpen(true);
  }, []);

  const handleJumpToPrologueStage = useCallback((stageIdx: number) => {
    setIsPlaying(false);
    setSelectedMonth(null);
    setSliderPos(prologueStageToSlider(stageIdx));
    setDrawerMode('prologue');
    if (isWideScreen()) setDrawerOpen(true);
  }, []);

  const handlePreviewLocationEvent = useCallback((ev: HistoricalEvent) => {
    setIsPlaying(false);
    setSliderPos(yearToSlider(ev.year));
    setSelectedMonth(ev.month ?? null);
    setSelectedEvent(ev);
    // Keep drawer in 'location' mode so user stays in "이 땅의 역사 흐름" while watching the map morph!
  }, []);

  const handlePlayLocationHistory = useCallback((startYear: number) => {
    setSelectedMonth(null);
    setSliderPos(yearToSlider(startYear));
    setIsPlaying(true);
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
      setIsPlaying(false);
      setClickedCoord({ lng, lat });

      if (mode === 'prologue') {
        setDrawerMode('prologue');
        setDrawerOpen(true);
        return;
      }

      const rawName = polity?.properties?.n || null;
      const resolved = rawName ? resolvePolityDisplay(rawName, currentYear) : null;

      const isNearKorea = lat >= 33 && lat <= 43 && lng >= 124 && lng <= 131;
      const radiusKm = isNearKorea ? 680 : 1450;

      const locationTimeline = getEventsNearLocation(lat, lng, radiusKm);
      const timeWin = currentYear < 0 ? 180 : currentYear < 1500 ? 100 : currentYear < 1900 ? 35 : 10;
      const nearbyEventsAtTime = locationTimeline
        .filter((e) => Math.abs(e.year - currentYear) <= timeWin)
        .sort((a, b) => Math.abs(a.year - currentYear) - Math.abs(b.year - currentYear));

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
          setSliderPos(yearToSlider(-2333));
          setDrawerMode('feed');
        } else {
          setSliderPos(prologueStageToSlider(nextStage));
        }
        return;
      }

      if (selectedMonth !== null) {
        let nextM = selectedMonth + direction;
        let nextY = currentYear;
        if (nextM > 12) {
          nextM = 1;
          nextY += 1;
        } else if (nextM < 1) {
          nextM = 12;
          nextY -= 1;
        }
        // 양 끝에서 연도만 자르면 12월 다음이 같은 해 1월이 되어 거꾸로 간다
        if (nextY > 2026 || nextY < TIMELINE_START_YEAR) return;
        if (nextY === 0) nextY = direction > 0 ? 1 : -1;
        setSelectedMonth(nextM);
        setSliderPos(yearToSlider(nextY));
        return;
      }

      if (direction > 0) {
        const nextEv = ALL_EVENTS.find((e) => e.year > currentYear);
        if (nextEv) {
          setSliderPos(yearToSlider(nextEv.year));
        } else {
          setSliderPos(SLIDER_MAX);
        }
      } else {
        const prevEv = [...ALL_EVENTS].reverse().find((e) => e.year < currentYear && e.year >= TIMELINE_START_YEAR);
        if (prevEv) {
          setSliderPos(yearToSlider(prevEv.year));
        } else {
          setSliderPos(prologueStageToSlider(PROLOGUE_STAGES.length - 1));
        }
      }
    },
    [mode, prologueStageIndex, selectedMonth, currentYear]
  );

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
      <WorldAtlasMap
        mode={mode}
        prologueStage={prologueStage}
        currentYear={currentYear}
        baseLand={baseLand}
        highResLand={highResLand}
        polities={polities}
        activeEvents={activeEvents}
        activeActions={activeActions}
        selectedEventId={selectedEvent?.id || null}
        selectedPolityName={clickedLocation?.polityRawName || null}
        clickedCoord={clickedCoord}
        cameraTarget={cameraTarget}
        drawerOpen={drawerOpen}
        onSelectEvent={(ev) => handleSelectEvent(ev, false)}
        onMapLocationClick={handleMapLocationClick}
        onProloguePointClick={() => {
          setDrawerMode('prologue');
          setDrawerOpen(true);
        }}
        onZoomChange={handleZoomChange}
      />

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

      <InspectorDrawer
        open={drawerOpen}
        drawerMode={drawerMode}
        currentYear={currentYear}
        selectedMonth={selectedMonth}
        isPlaying={isPlaying}
        prologueStage={prologueStage}
        activeEvents={activeEvents}
        selectedEvent={selectedEvent}
        clickedLocation={clickedLocation}
        hasGeminiKey={hasGeminiKey}
        onClose={() => setDrawerOpen(false)}
        onSwitchToFeed={() => setDrawerMode('feed')}
        onSelectEvent={handleSelectEvent}
        onPreviewLocationEvent={handlePreviewLocationEvent}
        onPlayLocationHistory={handlePlayLocationHistory}
        onTogglePlay={() => setIsPlaying((p) => !p)}
        onOpenSettings={() => setSettingsOpen(true)}
        onNextPrologue={() => handleJumpToPrologueStage(prologueStageIndex + 1)}
        onEnterHistory={() => {
          setSliderPos(yearToSlider(-2333));
          setDrawerMode('feed');
          handleFocusRegion('korea');
        }}
      />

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

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onKeyUpdated={setHasGeminiKey}
      />
    </div>
  );
}

export default App;
