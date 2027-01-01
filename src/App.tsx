import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import type { FeatureCollection } from 'geojson';
import { Compass, X, Trophy, CheckCircle2 } from 'lucide-react';
import type {
  HistoricalEvent,
  EventCategory,
  RegionId,
  MapSnapshotMeta,
  ClickedLocationContext,
  WorldviewMode,
  EduLevel,
  MapQuest,
  PlayerProgress,
} from './types/history';
import { getPrologueStages } from './data/prologue';
import { HISTORICAL_ACTIONS } from './data/historicalActions';
import { COLLECTIBLE_CARDS } from './data/questsAndQuizzes';
import {
  getEventsByWorldview,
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
import { hasLiveAiConnection } from './services/geminiService';
import {
  loadEduPreferences,
  saveEduPreferences,
  loadPlayerProgress,
  savePlayerProgress,
} from './services/progressService';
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
import { GameHubModal } from './components/GameHubModal';

const CATEGORY_LIST: (EventCategory | 'all')[] = [
  'all',
  'empire',
  'war',
  'politics',
  'culture',
  'science',
  'economy',
];

const isWideScreen = () => typeof window === 'undefined' || window.innerWidth >= 1024;

export function App() {
  // Persisted Education Preferences (교과서 vs 창조·성경사, 초등 vs 중등·한능검 vs 심화)
  const [worldview, setWorldview] = useState<WorldviewMode>(() => loadEduPreferences().worldview);
  const [eduLevel, setEduLevel] = useState<EduLevel>(() => loadEduPreferences().eduLevel);

  // Gamified Exploration Progress (XP, Quests, Quizzes, Hero Cards)
  const [progress, setProgress] = useState<PlayerProgress>(() => loadPlayerProgress());
  const [gameHubOpen, setGameHubOpen] = useState<boolean>(false);
  const [gameHubTab, setGameHubTab] = useState<'quests' | 'quiz' | 'cards'>('quests');
  const [activeQuest, setActiveQuest] = useState<MapQuest | null>(null);
  const [questFoundIds, setQuestFoundIds] = useState<string[]>([]);
  const [celebrationToast, setCelebrationToast] = useState<{
    title: string;
    detail: string;
    cardId?: string;
  } | null>(null);

  // Start at Prologue Stage 0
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

  // AI Settings
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [hasLiveAi, setHasLiveAi] = useState<boolean>(() => hasLiveAiConnection());

  // Persist prefs & progress
  useEffect(() => {
    saveEduPreferences({ worldview, eduLevel });
  }, [worldview, eduLevel]);

  useEffect(() => {
    savePlayerProgress(progress);
  }, [progress]);

  const prologueStages = useMemo(() => getPrologueStages(worldview), [worldview]);
  const worldviewEvents = useMemo(() => getEventsByWorldview(worldview), [worldview]);

  const timelinePos = useMemo(() => sliderToPosition(sliderPos), [sliderPos]);
  const mode = timelinePos.mode;
  const prologueStageIndex = mode === 'prologue' ? timelinePos.stageIndex : 0;
  const prologueStage = mode === 'prologue' ? prologueStages[prologueStageIndex] : null;
  const currentYear = mode === 'history' ? timelinePos.year : -10000;

  // Load manifest + 50m base land immediately, preload 10m high-res land
  useEffect(() => {
    loadManifest().then(setManifest).catch(console.error);
    loadBaseLand()
      .then((land) => {
        setBaseLand(land);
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

  // Load historical border TopoJSON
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

  // Active events for current year/month (plus always include active quest target events so kids can spot & click them!)
  const activeEvents = useMemo(() => {
    if (mode !== 'history') return [];
    const base = getEventsForTime(currentYear, selectedMonth, scope, categoryFilter, worldview);
    if (!activeQuest) return base;
    const baseIds = new Set(base.map((e) => e.id));
    const extraQuestEvents = worldviewEvents.filter(
      (e) => activeQuest.targetEventIds.includes(e.id) && !baseIds.has(e.id)
    );
    return [...extraQuestEvents, ...base];
  }, [mode, currentYear, selectedMonth, scope, categoryFilter, worldview, activeQuest, worldviewEvents]);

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

  const showToast = useCallback((title: string, detail: string, cardId?: string) => {
    setCelebrationToast({ title, detail, cardId });
  }, []);

  // Auto-dismiss celebration toast after 5s
  useEffect(() => {
    if (!celebrationToast) return;
    const timer = setTimeout(() => setCelebrationToast(null), 5500);
    return () => clearTimeout(timer);
  }, [celebrationToast]);

  // Record discovered event + check active quest completion + bonus card unlock!
  const recordEventDiscovery = useCallback(
    (ev: HistoricalEvent) => {
      setProgress((prev) => {
        const alreadyDiscovered = prev.discoveredEventIds.includes(ev.id);
        const nextDiscovered = alreadyDiscovered
          ? prev.discoveredEventIds
          : [...prev.discoveredEventIds, ev.id];
        const bonusXp = alreadyDiscovered ? 0 : 8;

        // Every 5 unique events discovered unlocks a locked R/SR hero card automatically!
        let nextCards = prev.unlockedCardIds;
        if (!alreadyDiscovered && nextDiscovered.length % 5 === 0) {
          const lockedBonus = COLLECTIBLE_CARDS.find(
            (c) =>
              !prev.unlockedCardIds.includes(c.id) &&
              (worldview === 'creation' || c.region !== 'bible')
          );
          if (lockedBonus) {
            nextCards = [...prev.unlockedCardIds, lockedBonus.id];
            setTimeout(() => {
              showToast(
                `🎉 새 영웅 카드 획득: ${lockedBonus.emoji} ${lockedBonus.name}!`,
                `역사 사건 ${nextDiscovered.length}개 탐험 달성 보상으로 도감에 등록되었어요!`,
                lockedBonus.id
              );
            }, 150);
          }
        }

        return {
          ...prev,
          xp: prev.xp + bonusXp,
          discoveredEventIds: nextDiscovered,
          unlockedCardIds: nextCards,
        };
      });

      // Check Active Map Quest progress
      if (activeQuest && activeQuest.targetEventIds.includes(ev.id)) {
        setQuestFoundIds((prevFound) => {
          if (prevFound.includes(ev.id)) return prevFound;
          const nextFound = [...prevFound, ev.id];
          if (nextFound.length >= activeQuest.targetEventIds.length) {
            const rewardCard = COLLECTIBLE_CARDS.find((c) => c.id === activeQuest.rewardCardId);
            setProgress((prev) => ({
              ...prev,
              xp: prev.xp + (prev.completedQuestIds.includes(activeQuest.id) ? 20 : activeQuest.rewardXp),
              completedQuestIds: prev.completedQuestIds.includes(activeQuest.id)
                ? prev.completedQuestIds
                : [...prev.completedQuestIds, activeQuest.id],
              unlockedCardIds: prev.unlockedCardIds.includes(activeQuest.rewardCardId)
                ? prev.unlockedCardIds
                : [...prev.unlockedCardIds, activeQuest.rewardCardId],
            }));
            setTimeout(() => {
              showToast(
                `🏆 미션 클리어! [${activeQuest.badgeName}]`,
                rewardCard
                  ? `+${activeQuest.rewardXp} XP & ${rewardCard.emoji} ${rewardCard.name} (${rewardCard.rarity}) 카드 획득!`
                  : `+${activeQuest.rewardXp} XP 획득!`,
                activeQuest.rewardCardId
              );
            }, 150);
            setActiveQuest(null);
            return [];
          }
          return nextFound;
        });
      }
    },
    [activeQuest, worldview, showToast]
  );

  const handleStartQuest = useCallback(
    (quest: MapQuest) => {
      setIsPlaying(false);
      setActiveQuest(quest);
      setQuestFoundIds([]);
      setSelectedMonth(null);
      setScope('all');
      setCategoryFilter('all');
      setSliderPos(yearToSlider(quest.targetYear));
      setDrawerMode('feed');
      handleFocusRegion(quest.focusRegion);
    },
    [handleFocusRegion]
  );

  const handleSolveQuiz = useCallback(
    (quizId: string, rewardXp: number) => {
      setProgress((prev) => {
        const isNew = !prev.solvedQuizIds.includes(quizId);
        const nextSolved = isNew ? [...prev.solvedQuizIds, quizId] : prev.solvedQuizIds;
        let nextCards = prev.unlockedCardIds;
        // Unlock a new hero card every 3 newly solved quizzes!
        if (isNew && nextSolved.length % 3 === 0) {
          const nextLocked = COLLECTIBLE_CARDS.find(
            (c) =>
              !prev.unlockedCardIds.includes(c.id) &&
              (worldview === 'creation' || c.region !== 'bible')
          );
          if (nextLocked) {
            nextCards = [...prev.unlockedCardIds, nextLocked.id];
            setTimeout(() => {
              showToast(
                `🎴 퀴즈 보상 카드 획득: ${nextLocked.emoji} ${nextLocked.name}!`,
                `퀴즈 ${nextSolved.length}문제 정답 달성! 인물 도감에서 확인해 보세요.`,
                nextLocked.id
              );
            }, 150);
          }
        }
        return {
          ...prev,
          xp: prev.xp + (isNew ? rewardXp : 5),
          solvedQuizIds: nextSolved,
          unlockedCardIds: nextCards,
        };
      });
    },
    [worldview, showToast]
  );

  const handleSliderChange = useCallback((pos: number) => {
    setSelectedMonth(null);
    setSliderPos(pos);
  }, []);

  // Re-resolve clicked location's polity & time-synced events dynamically
  useEffect(() => {
    if (mode !== 'history' || drawerMode !== 'location' || !clickedCoord || !polities) return;
    const hit = findPolityAtPoint(polities, clickedCoord.lng, clickedCoord.lat);
    const rawName = hit?.properties?.n || null;
    const resolved = rawName ? resolvePolityDisplay(rawName, currentYear) : null;
    const isNearKorea =
      clickedCoord.lat >= 33 && clickedCoord.lat <= 43 && clickedCoord.lng >= 124 && clickedCoord.lng <= 131;
    const radiusKm = isNearKorea ? 680 : 1450;
    const locationTimeline = getEventsNearLocation(clickedCoord.lat, clickedCoord.lng, radiusKm, worldview);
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
  }, [mode, drawerMode, clickedCoord, polities, currentYear, worldview]);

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

  const handlePreviewLocationEvent = useCallback(
    (ev: HistoricalEvent) => {
      setIsPlaying(false);
      setSliderPos(yearToSlider(ev.year));
      setSelectedMonth(ev.month ?? null);
      setSelectedEvent(ev);
      recordEventDiscovery(ev);
    },
    [recordEventDiscovery]
  );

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
      recordEventDiscovery(ev);
    },
    [flyTo, recordEventDiscovery]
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

      const locationTimeline = getEventsNearLocation(lat, lng, radiusKm, worldview);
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
    [mode, currentYear, worldview]
  );

  const handleStepTime = useCallback(
    (direction: -1 | 1) => {
      setIsPlaying(false);
      if (mode === 'prologue') {
        const nextStage = prologueStageIndex + direction;
        if (nextStage < 0) return;
        if (nextStage >= prologueStages.length) {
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
        if (nextY > 2026 || nextY < TIMELINE_START_YEAR) return;
        if (nextY === 0) nextY = direction > 0 ? 1 : -1;
        setSelectedMonth(nextM);
        setSliderPos(yearToSlider(nextY));
        return;
      }

      if (direction > 0) {
        const nextEv = worldviewEvents.find((e) => e.year > currentYear);
        if (nextEv) {
          setSliderPos(yearToSlider(nextEv.year));
        } else {
          setSliderPos(SLIDER_MAX);
        }
      } else {
        const prevEv = [...worldviewEvents]
          .reverse()
          .find((e) => e.year < currentYear && e.year >= TIMELINE_START_YEAR);
        if (prevEv) {
          setSliderPos(yearToSlider(prevEv.year));
        } else {
          setSliderPos(prologueStageToSlider(prologueStages.length - 1));
        }
      }
    },
    [mode, prologueStageIndex, prologueStages.length, selectedMonth, currentYear, worldviewEvents]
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
        if (gameHubOpen) setGameHubOpen(false);
        else if (settingsOpen) setSettingsOpen(false);
        else setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleStepTime, handleFocusRegion, settingsOpen, gameHubOpen]);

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
        worldview={worldview}
        eduLevel={eduLevel}
        progress={progress}
        onScopeChange={setScope}
        onWorldviewChange={(w) => setWorldview(w)}
        onEduLevelChange={(l) => setEduLevel(l)}
        onFocusRegion={handleFocusRegion}
        onSelectSearchEvent={(ev) => handleSelectEvent(ev, true)}
        onOpenGameHub={() => {
          setGameHubTab('quests');
          setGameHubOpen(true);
        }}
        hasGeminiKey={hasLiveAi}
        onOpenSettings={() => setSettingsOpen(true)}
        drawerOpen={drawerOpen}
        onToggleDrawer={() => setDrawerOpen((o) => !o)}
      />

      {/* Active Map Quest Tracker Floating Pill */}
      {activeQuest && (
        <div className="fixed left-1/2 -translate-x-1/2 top-[112px] z-30 w-[calc(100vw-32px)] max-w-lg">
          <div className="atlas-glass rounded-2xl px-4 py-2.5 border border-amber-400/50 bg-gradient-to-r from-amber-950/70 via-slate-950/90 to-cyan-950/70 shadow-2xl flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300">
                <Compass className="w-4 h-4 shrink-0 animate-spin" style={{ animationDuration: '8s' }} />
                <span className="truncate">{activeQuest.title}</span>
                <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 font-mono-num text-[11px] shrink-0">
                  {questFoundIds.length} / {activeQuest.targetEventIds.length}
                </span>
              </div>
              <p className="text-[11px] text-slate-200 mt-0.5">{activeQuest.hint}</p>
            </div>
            <button
              onClick={() => {
                setActiveQuest(null);
                setQuestFoundIds([]);
              }}
              className="w-6 h-6 rounded-lg hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer shrink-0"
              title="미션 중단"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Celebration Toast when completing quest or unlocking Hero Card */}
      {celebrationToast && (
        <div className="fixed left-1/2 -translate-x-1/2 top-[176px] z-50 w-[calc(100vw-32px)] max-w-md">
          <div className="atlas-glass rounded-2xl p-4 border border-emerald-400/60 bg-gradient-to-r from-emerald-950/85 via-slate-950/95 to-amber-950/85 shadow-2xl flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <CheckCircle2 className="w-7 h-7 text-emerald-400 shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-white">{celebrationToast.title}</div>
                <div className="text-xs text-emerald-100/90 mt-0.5">{celebrationToast.detail}</div>
              </div>
            </div>
            <button
              onClick={() => {
                setCelebrationToast(null);
                setGameHubTab('cards');
                setGameHubOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-[11px] shrink-0 flex items-center gap-1 cursor-pointer"
            >
              <Trophy className="w-3.5 h-3.5" />
              도감 보기
            </button>
          </div>
        </div>
      )}

      {/* Category Filter Pills (History Mode) */}
      {mode === 'history' && (
        <div className="fixed left-4 top-[78px] z-20 hidden md:flex items-center gap-1 atlas-glass-soft rounded-xl p-1">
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
        worldview={worldview}
        eduLevel={eduLevel}
        prologueStage={prologueStage}
        activeEvents={activeEvents}
        selectedEvent={selectedEvent}
        clickedLocation={clickedLocation}
        hasGeminiKey={hasLiveAi}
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
        worldview={worldview}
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

      <GameHubModal
        open={gameHubOpen}
        initialTab={gameHubTab}
        eduLevel={eduLevel}
        worldview={worldview}
        progress={progress}
        activeQuestId={activeQuest?.id || null}
        onClose={() => setGameHubOpen(false)}
        onStartQuest={handleStartQuest}
        onSolveQuiz={handleSolveQuiz}
        onJumpToEvent={(ev) => handleSelectEvent(ev, true)}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onKeyUpdated={setHasLiveAi}
      />
    </div>
  );
}

export default App;
