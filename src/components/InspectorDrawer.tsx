import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  Sparkles,
  Search,
  BookOpen,
  MapPin,
  Clock,
  Crown,
  Send,
  Loader2,
  ExternalLink,
  History,
  Check,
  ChevronRight,
  Compass,
  Play,
  Pause,
  ChevronLeft,
  Volume2,
  VolumeX,
  GraduationCap,
  ScrollText,
} from 'lucide-react';
import type {
  HistoricalEvent,
  ClickedLocationContext,
  PrologueStage,
  EduLevel,
  WorldviewMode,
} from '../types/history';
import { CATEGORY_META, formatYear } from '../data/events';
import { formatEventForLevel, EDU_LEVEL_META } from '../utils/eduFormatter';
import { speakKorean, stopSpeaking, isTtsSupported } from '../services/ttsService';
import {
  getStoredGeminiKey,
  getAiProxyUrl,
  askGeminiDirect,
  generateBuiltInTeacherReply,
  buildGoogleSearchUrl,
  buildWikipediaUrl,
  buildGeminiWebPrompt,
  openGeminiWebWithPrompt,
  type GeminiChatMessage,
} from '../services/geminiService';

export type DrawerMode = 'feed' | 'event' | 'location' | 'prologue';

interface InspectorDrawerProps {
  open: boolean;
  drawerMode: DrawerMode;
  currentYear: number;
  selectedMonth: number | null;
  isPlaying: boolean;
  worldview: WorldviewMode;
  eduLevel: EduLevel;
  prologueStage: PrologueStage | null;
  activeEvents: HistoricalEvent[];
  selectedEvent: HistoricalEvent | null;
  clickedLocation: ClickedLocationContext | null;
  hasGeminiKey: boolean;
  onClose: () => void;
  onSwitchToFeed: () => void;
  onSelectEvent: (ev: HistoricalEvent, jumpTime?: boolean) => void;
  onPreviewLocationEvent: (ev: HistoricalEvent) => void;
  onPlayLocationHistory: (startYear: number) => void;
  onTogglePlay: () => void;
  onOpenSettings: () => void;
  onNextPrologue?: () => void;
  onEnterHistory?: () => void;
}

export const InspectorDrawer: React.FC<InspectorDrawerProps> = ({
  open,
  drawerMode,
  currentYear,
  selectedMonth,
  isPlaying,
  worldview,
  eduLevel,
  prologueStage,
  activeEvents,
  selectedEvent,
  clickedLocation,
  hasGeminiKey,
  onClose,
  onSwitchToFeed,
  onSelectEvent,
  onPreviewLocationEvent,
  onPlayLocationHistory,
  onTogglePlay,
  onOpenSettings,
  onNextPrologue,
  onEnterHistory,
}) => {
  const [locationTab, setLocationTab] = useState<'now' | 'timeline'>('now');
  const [aiMessages, setAiMessages] = useState<GeminiChatMessage[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [followUp, setFollowUp] = useState('');
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const drawerBodyRef = useRef<HTMLDivElement | null>(null);
  const activeTimelineItemRef = useRef<HTMLDivElement | null>(null);

  const closestTimelineInfo = useMemo(() => {
    const list = clickedLocation?.locationTimeline || [];
    if (list.length === 0) return { idx: -1, id: null as string | null };
    let bestIdx = 0;
    let bestDiff = Infinity;
    for (let i = 0; i < list.length; i++) {
      const d = Math.abs(list[i].year - currentYear);
      if (d < bestDiff) {
        bestDiff = d;
        bestIdx = i;
      }
    }
    return { idx: bestIdx, id: list[bestIdx].id };
  }, [clickedLocation?.locationTimeline, currentYear]);

  useEffect(() => {
    if (drawerMode !== 'location' || locationTab !== 'timeline') return;
    const container = drawerBodyRef.current;
    const item = activeTimelineItemRef.current;
    if (!container || !item) return;

    const cRect = container.getBoundingClientRect();
    const iRect = item.getBoundingClientRect();
    const targetTop =
      container.scrollTop + (iRect.top - cRect.top) - cRect.height * 0.42 + iRect.height * 0.5;
    container.scrollTo({
      top: Math.max(0, targetTop),
      behavior: isPlaying ? 'auto' : 'smooth',
    });
  }, [closestTimelineInfo.id, drawerMode, locationTab, isPlaying]);

  const subjectKey =
    drawerMode === 'event' && selectedEvent
      ? `ev:${selectedEvent.id}`
      : drawerMode === 'location' && clickedLocation
      ? `loc:${clickedLocation.polityRawName || `${clickedLocation.lat.toFixed(1)},${clickedLocation.lng.toFixed(1)}`}:${currentYear}`
      : drawerMode === 'prologue' && prologueStage
      ? `pro:${prologueStage.id}`
      : 'feed';

  const latestSubjectRef = useRef(subjectKey);

  useEffect(() => {
    latestSubjectRef.current = subjectKey;
    setAiMessages([]);
    setAiLoading(false);
    setAiError(null);
    setFollowUp('');
    stopSpeaking();
    setIsSpeaking(false);
  }, [subjectKey]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const formattedEvent = useMemo(
    () => (selectedEvent ? formatEventForLevel(selectedEvent, eduLevel) : null),
    [selectedEvent, eduLevel]
  );

  if (!open) return null;

  const handleToggleTts = (script: string) => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    setIsSpeaking(true);
    speakKorean(script, {
      rate: eduLevel === 'elementary' ? 0.94 : 1.0,
      onEnd: () => setIsSpeaking(false),
    });
  };

  const getDeepDiveMeta = () => {
    if (drawerMode === 'event' && selectedEvent) {
      return {
        subject: `${selectedEvent.title} (${formatYear(selectedEvent.year, selectedEvent.month)})`,
        searchQuery: `${selectedEvent.title} ${selectedEvent.year < 0 ? '기원전 ' + Math.abs(selectedEvent.year) + '년' : selectedEvent.year + '년'} 역사`,
        context: `사건: ${selectedEvent.title} (${selectedEvent.titleEn})\n시기: ${formatYear(selectedEvent.year, selectedEvent.month, selectedEvent.day)}\n장소: ${selectedEvent.locationName}\n관련 국가: ${selectedEvent.polity || '미상'}\n요약: ${selectedEvent.summary}\n역사적 영향: ${selectedEvent.impact}`,
      };
    }
    if (drawerMode === 'location' && clickedLocation) {
      const name =
        clickedLocation.polityNameKo ||
        `위도 ${clickedLocation.lat.toFixed(1)}, 경도 ${clickedLocation.lng.toFixed(1)} 지역`;
      return {
        subject: `${formatYear(currentYear)} ${name}의 역사`,
        searchQuery: `${name} ${currentYear < 0 ? '기원전 ' + Math.abs(currentYear) + '년' : currentYear + '년'} 역사`,
        context: `시점: ${formatYear(currentYear, selectedMonth)}\n선택 국가/영역: ${name} (${clickedLocation.polityRawName || '지역'})\n좌표: 위도 ${clickedLocation.lat.toFixed(2)}, 경도 ${clickedLocation.lng.toFixed(2)}\n${clickedLocation.polityInfo?.summary || ''}`,
      };
    }
    if (drawerMode === 'prologue' && prologueStage) {
      return {
        subject: `${prologueStage.title} (${prologueStage.timeLabel})`,
        searchQuery: `${prologueStage.title} 역사`,
        context: `시기: ${prologueStage.timeLabel}\n제목: ${prologueStage.title}\n요약: ${prologueStage.summary}\n영향: ${prologueStage.impact}`,
      };
    }
    return {
      subject: `${formatYear(currentYear, selectedMonth)} 세계사와 한국사`,
      searchQuery: `${currentYear < 0 ? '기원전 ' + Math.abs(currentYear) + '년' : currentYear + '년'} 세계사 한국사`,
      context: `현재 보고 있는 시점: ${formatYear(currentYear, selectedMonth)}`,
    };
  };

  const deepMeta = getDeepDiveMeta();

  const handleAskTeacher = async (customQuestion?: string) => {
    const userText =
      customQuestion ||
      (eduLevel === 'elementary'
        ? `"${deepMeta.subject}" 이야기를 초등학생도 재미있게 이해할 수 있게 쉽게 들려줘!`
        : eduLevel === 'middle'
        ? `"${deepMeta.subject}"의 교과서 단원, 인과관계, 한능검·내신 시험 핵심 포인트를 정리해줘.`
        : `"${deepMeta.subject}"에 대해 핵심 배경, 동시대 세계사·한국사 연관성, 흥미로운 비하인드를 정리해줘.`);

    const nextHistory: GeminiChatMessage[] = [...aiMessages, { role: 'user', text: userText }];
    const requestSubject = subjectKey;
    setAiMessages(nextHistory);
    setAiError(null);

    const key = getStoredGeminiKey();
    const proxy = getAiProxyUrl();

    // If neither live Gemini API key nor proxy server is configured yet,
    // immediately respond with our Built-In Smart Local History Teacher (zero dead-ends for kids!)
    if (!key && !proxy) {
      const reply = generateBuiltInTeacherReply({
        question: userText,
        event: drawerMode === 'event' ? selectedEvent : null,
        year: drawerMode === 'event' && selectedEvent ? selectedEvent.year : currentYear,
        subject: deepMeta.subject,
        eduLevel,
        worldview,
      });
      setAiMessages([...nextHistory, { role: 'model', text: reply }]);
      return;
    }

    setAiLoading(true);
    try {
      const roleTone =
        eduLevel === 'elementary'
          ? '당신은 초등학생에게 역사를 재미있고 따뜻하게 들려주는 친절한 AI 역사 선생님입니다. 어려운 한자어를 피하고 쉬운 비유와 다정한 해요체로 설명하세요.'
          : eduLevel === 'middle'
          ? '당신은 중학생 내신과 한국사능력검정시험(한능검) 1타 AI 역사 선생님입니다. 교과서 단원, 배경→전개→결과 인과관계, 핵심 사료, 출제 포인트를 깔끔하게 정리하세요.'
          : '당신은 세계사와 한국사에 정통한 박식한 역사 해설가(크로노 아틀라스 AI 튜터)입니다.';
      const wvNote =
        worldview === 'creation'
          ? '사용자는 창조론·성경사 모드를 보고 있으므로 성경 역사와 세계사·한국사의 동시대 연관성을 존중하여 설명하세요.'
          : '사용자는 대한민국 초·중등 교과서 모드를 보고 있으므로 표준 역사 교과서와 한능검 기준으로 정확하게 설명하세요.';

      const sys = `${roleTone}\n${wvNote}\n\n[현재 지도 컨텍스트]\n${deepMeta.context}`;
      const reply = await askGeminiDirect(key, sys, nextHistory);
      if (latestSubjectRef.current !== requestSubject) return;
      setAiMessages([...nextHistory, { role: 'model', text: reply }]);
    } catch (err) {
      if (latestSubjectRef.current !== requestSubject) return;
      setAiError(err instanceof Error ? err.message : 'AI 역사 선생님 호출 중 오류가 발생했습니다.');
    } finally {
      if (latestSubjectRef.current === requestSubject) {
        setAiLoading(false);
      }
    }
  };

  const handleOpenGeminiWeb = async () => {
    const prompt = buildGeminiWebPrompt(deepMeta.subject, deepMeta.context, eduLevel);
    const copied = await openGeminiWebWithPrompt(prompt);
    if (copied) {
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 3200);
    }
  };

  const handleFollowUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUp.trim() || aiLoading) return;
    const q = followUp.trim();
    setFollowUp('');
    handleAskTeacher(q);
  };

  const quickChips =
    eduLevel === 'elementary'
      ? ['쉽게 이야기처럼 들려줘!', '그때 다른 나라는 어땠어?', '즉석 퀴즈 내줘!']
      : ['한능검·시험 핵심 포인트', '동시대 한국사·세계사 비교', '즉석 확인 문제'];

  const renderDeepDiveBar = () => (
    <div className="mt-4 pt-4 border-t border-slate-800/90 space-y-2.5">
      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
        <span className="flex items-center gap-1.5">
          <GraduationCap className="w-4 h-4 text-cyan-400" />
          내장 AI 역사 선생님 ({EDU_LEVEL_META[eduLevel].label})
        </span>
        {!hasGeminiKey && (
          <button
            onClick={onOpenSettings}
            className="text-[10px] text-cyan-300 hover:underline cursor-pointer"
          >
            실시간 Gemini 연결 ⚙
          </button>
        )}
      </div>

      {/* Age-Tailored Quick Question Chips */}
      <div className="flex flex-wrap gap-1.5">
        {quickChips.map((chip) => (
          <button
            key={chip}
            onClick={() => handleAskTeacher(chip)}
            disabled={aiLoading}
            className="px-2.5 py-1 rounded-full bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-100 text-[11px] font-medium transition cursor-pointer disabled:opacity-50"
          >
            ✨ {chip}
          </button>
        ))}
      </div>

      {/* In-App AI Teacher Chat Box (Always ready!) */}
      {(aiMessages.length > 0 || aiError) && (
        <div className="rounded-xl bg-slate-950/85 border border-cyan-500/30 p-3 space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-cyan-300">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              AI 역사 선생님 답변
            </span>
            {isTtsSupported() && aiMessages.length > 0 && (
              <button
                onClick={() => {
                  const lastModel = [...aiMessages].reverse().find((m) => m.role === 'model');
                  if (lastModel) handleToggleTts(lastModel.text);
                }}
                className="text-[10px] px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1 cursor-pointer"
              >
                {isSpeaking ? <VolumeX className="w-3 h-3 text-amber-300" /> : <Volume2 className="w-3 h-3 text-cyan-300" />}
                <span>{isSpeaking ? '멈추기' : '답변 듣기'}</span>
              </button>
            )}
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1 text-xs leading-relaxed">
            {aiMessages.map((m, idx) => (
              <div
                key={idx}
                className={
                  m.role === 'user'
                    ? 'bg-cyan-500/10 border border-cyan-500/20 rounded-lg px-2.5 py-1.5 text-cyan-100 font-medium'
                    : 'text-slate-200 whitespace-pre-wrap'
                }
              >
                {m.text}
              </div>
            ))}
            {aiLoading && (
              <div className="flex items-center gap-2 text-cyan-300 text-xs py-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                역사 선생님이 설명을 준비하고 있어요...
              </div>
            )}
            {aiError && (
              <div className="text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg p-2 text-[11px]">
                오류: {aiError}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Always-visible question input for kids */}
      <form onSubmit={handleFollowUpSubmit} className="flex gap-1.5">
        <input
          id="atlas-ai-teacher-input"
          name="atlas-ai-teacher-input"
          type="text"
          value={followUp}
          onChange={(e) => setFollowUp(e.target.value)}
          placeholder={
            eduLevel === 'elementary'
              ? '궁금한 걸 물어봐! (예: 이때 다른 나라는?)'
              : 'AI 역사 선생님에게 질문하기...'
          }
          className="flex-1 bg-slate-900/90 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
        />
        <button
          type="submit"
          disabled={aiLoading || !followUp.trim()}
          className="px-3 py-2 rounded-xl bg-cyan-500/25 hover:bg-cyan-500/40 text-cyan-200 disabled:opacity-40 cursor-pointer transition"
          title="질문 보내기"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>

      {/* External Deep Dive Links */}
      <div className="grid grid-cols-3 gap-1.5 pt-1">
        <button
          onClick={handleOpenGeminiWeb}
          className="py-1.5 px-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-400/30 text-purple-200 text-[11px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer"
          title="최적화된 질문 프롬프트를 복사하고 Gemini 웹을 엽니다"
        >
          {copiedNotice ? <Check className="w-3 h-3 text-emerald-300" /> : <ExternalLink className="w-3 h-3" />}
          <span>{copiedNotice ? '복사됨!' : 'Gemini 웹'}</span>
        </button>

        <a
          href={buildGoogleSearchUrl(deepMeta.searchQuery)}
          target="_blank"
          rel="noopener noreferrer"
          className="py-1.5 px-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-semibold flex items-center justify-center gap-1 transition"
        >
          <Search className="w-3 h-3 text-cyan-300" />
          <span>Google</span>
        </a>

        <a
          href={buildWikipediaUrl(deepMeta.subject.split('(')[0].trim())}
          target="_blank"
          rel="noopener noreferrer"
          className="py-1.5 px-2 rounded-xl bg-slate-900/70 hover:bg-slate-800 border border-slate-800 text-slate-300 text-[11px] flex items-center justify-center gap-1 transition"
        >
          <BookOpen className="w-3 h-3 text-slate-400" />
          <span>위키백과</span>
        </a>
      </div>
    </div>
  );

  return (
    <aside className="fixed top-[72px] right-3 md:right-4 bottom-[225px] md:bottom-[172px] 2xl:bottom-[142px] w-[calc(100vw-24px)] sm:w-[385px] md:w-[410px] z-30 atlas-glass rounded-2xl flex flex-col overflow-hidden shadow-2xl">
      {/* Drawer Header */}
      <div className="px-4 py-3 border-b border-slate-800/90 flex items-center justify-between gap-2 shrink-0 bg-slate-950/40">
        <div className="flex items-center gap-2 min-w-0">
          {drawerMode !== 'feed' && drawerMode !== 'prologue' && (
            <button
              onClick={onSwitchToFeed}
              className="text-[11px] px-2 py-1 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-300 cursor-pointer transition shrink-0"
            >
              ← 목록
            </button>
          )}
          <span className="text-xs font-bold text-slate-100 truncate">
            {drawerMode === 'prologue'
              ? worldview === 'textbook'
                ? '선사·청동기 프롤로그 (교과서 모드)'
                : '태초의 서막 · 창조·성경사 모드'
              : drawerMode === 'event'
              ? `역사 사건 · ${EDU_LEVEL_META[eduLevel].label}`
              : drawerMode === 'location'
              ? '그 때 그 곳 · 이 땅의 역사 흐름'
              : `${formatYear(currentYear, selectedMonth)} 세계 · 한국`}
          </span>
        </div>
        <button
          onClick={() => {
            stopSpeaking();
            setIsSpeaking(false);
            onClose();
          }}
          className="w-7 h-7 rounded-lg hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Drawer Body */}
      <div ref={drawerBodyRef} className="flex-1 overflow-y-auto overscroll-contain p-4">
        {/* === MODE 1: PROLOGUE STAGE === */}
        {drawerMode === 'prologue' && prologueStage && (
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <div
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border"
                style={{
                  color: prologueStage.accentColor,
                  backgroundColor: `${prologueStage.accentColor}22`,
                  borderColor: `${prologueStage.accentColor}55`,
                }}
              >
                <Sparkles className="w-3 h-3" />
                {prologueStage.timeLabel}
              </div>

              {isTtsSupported() && (
                <button
                  onClick={() =>
                    handleToggleTts(
                      `${prologueStage.title}. ${
                        eduLevel === 'elementary' && prologueStage.elementarySummary
                          ? prologueStage.elementarySummary
                          : prologueStage.summary
                      }`
                    )
                  }
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 transition cursor-pointer border ${
                    isSpeaking
                      ? 'bg-amber-500/25 border-amber-400/50 text-amber-200'
                      : 'bg-cyan-500/15 border-cyan-400/35 text-cyan-200 hover:bg-cyan-500/25'
                  }`}
                >
                  {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{isSpeaking ? '음성 멈추기' : '음성 듣기'}</span>
                </button>
              )}
            </div>

            <h2 className="text-lg font-extrabold text-white leading-snug">{prologueStage.title}</h2>
            <p className="text-xs text-slate-400 mt-0.5">{prologueStage.subtitle}</p>

            <div className="grid grid-cols-2 gap-2 my-3.5">
              {prologueStage.highlights.map((h) => (
                <div key={h.label} className="bg-slate-900/75 border border-slate-800 rounded-xl p-2.5">
                  <div className="text-[10px] text-slate-400">{h.label}</div>
                  <div className="text-xs font-semibold text-slate-100 mt-0.5">{h.value}</div>
                </div>
              ))}
            </div>

            <p className="text-xs md:text-[13px] text-slate-200 leading-relaxed">
              {eduLevel === 'elementary' && prologueStage.elementarySummary
                ? prologueStage.elementarySummary
                : prologueStage.summary}
            </p>

            <div className="mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/25">
              <div className="text-[10px] font-bold text-amber-300 uppercase mb-1">
                {eduLevel === 'elementary' ? '⭐ 기억할 포인트' : '역사적 의의'}
              </div>
              <p className="text-xs text-amber-50/90 leading-relaxed">{prologueStage.impact}</p>
            </div>

            <div className="mt-3.5 space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-400">지도 위 핵심 흔적</div>
              {prologueStage.keyPoints.map((kp) => (
                <div
                  key={kp.label}
                  className="bg-slate-900/60 border border-slate-800 rounded-xl px-3 py-2 text-xs"
                >
                  <div className="font-semibold text-cyan-200 flex items-center gap-1.5">
                    <MapPin className="w-3 h-3 text-amber-400" />
                    {kp.label}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{kp.detail}</div>
                </div>
              ))}
            </div>

            <div className="flex gap-2 mt-4">
              {prologueStage.order < 4 ? (
                <button
                  onClick={onNextPrologue}
                  className="flex-1 py-2.5 rounded-xl bg-amber-500/25 hover:bg-amber-500/35 border border-amber-400/40 text-amber-100 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition"
                >
                  다음 시대로 넘어가기
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={onEnterHistory}
                  className="flex-1 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer transition"
                >
                  고조선·고대 문명 국경선 지도 시작하기 (BC 2333)
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {renderDeepDiveBar()}
          </div>
        )}

        {/* === MODE 2: EVENT DETAIL (Age-Adaptive + TTS + Primary Source + Exam Points!) === */}
        {drawerMode === 'event' && selectedEvent && formattedEvent && (
          <div>
            <div className="flex flex-wrap items-center gap-1.5 mb-2">
              <span
                className="px-2 py-0.5 rounded-md text-[11px] font-semibold border"
                style={{
                  color: CATEGORY_META[selectedEvent.category].color,
                  backgroundColor: CATEGORY_META[selectedEvent.category].bg,
                  borderColor: CATEGORY_META[selectedEvent.category].border,
                }}
              >
                {CATEGORY_META[selectedEvent.category].label}
              </span>
              {selectedEvent.region === 'korea' && (
                <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/35">
                  🇰🇷 한국사
                </span>
              )}
              <span className="ml-auto text-xs font-mono-num font-bold text-cyan-300">
                {formatYear(selectedEvent.year, selectedEvent.month, selectedEvent.day)}
                {selectedEvent.endYear ? ` ~ ${formatYear(selectedEvent.endYear)}` : ''}
              </span>
            </div>

            {/* Curriculum Unit Badge (Especially helpful in Middle/Exam mode) */}
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[11px] font-semibold text-sky-300 bg-sky-500/10 border border-sky-400/25 px-2.5 py-0.5 rounded-lg truncate">
                📘 {formattedEvent.curriculumUnit}
              </span>

              {isTtsSupported() && (
                <button
                  onClick={() => handleToggleTts(formattedEvent.ttsScript)}
                  className={`shrink-0 px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 transition cursor-pointer border ${
                    isSpeaking
                      ? 'bg-amber-500/25 border-amber-400/50 text-amber-200'
                      : 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200 hover:bg-emerald-500/25'
                  }`}
                  title="한국어 음성으로 읽어주기"
                >
                  {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  <span>{isSpeaking ? '멈추기' : '음성 듣기'}</span>
                </button>
              )}
            </div>

            <h2 className="text-lg font-extrabold text-white leading-snug">{selectedEvent.title}</h2>
            <div className="text-[11px] text-slate-400 mt-0.5">{selectedEvent.titleEn}</div>

            <div className="flex flex-wrap gap-2 mt-3 mb-3.5 text-[11px]">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-800 text-slate-200">
                <MapPin className="w-3 h-3 text-cyan-400" />
                {selectedEvent.locationName}
              </span>
              {selectedEvent.polity && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-800 text-amber-200">
                  <Crown className="w-3 h-3 text-amber-400" />
                  {selectedEvent.polity}
                </span>
              )}
            </div>

            {/* Main Age-Adapted Explanation */}
            <p className="text-xs md:text-[13px] text-slate-100 leading-relaxed">
              {formattedEvent.bodyText}
            </p>

            {/* Middle/Exam Mode: Primary Source (사료) & Exam Points */}
            {eduLevel === 'middle' && formattedEvent.primarySource && (
              <div className="mt-3 p-3 rounded-xl bg-amber-950/35 border border-amber-500/35">
                <div className="text-[10px] font-bold text-amber-300 flex items-center gap-1 mb-1">
                  <ScrollText className="w-3.5 h-3.5" />
                  핵심 사료 (시험 단골 제시문)
                </div>
                <p className="text-xs text-amber-100 italic leading-relaxed">
                  &ldquo;{formattedEvent.primarySource}&rdquo;
                </p>
              </div>
            )}

            {eduLevel === 'middle' && formattedEvent.examPoints.length > 0 && (
              <div className="mt-3 p-3 rounded-xl bg-sky-950/35 border border-sky-400/30">
                <div className="text-[10px] font-bold text-sky-300 mb-1.5">
                  🎯 내신 · 한국사능력검정시험 핵심 정리
                </div>
                <ul className="space-y-1 text-xs text-sky-100/95">
                  {formattedEvent.examPoints.map((pt, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="text-cyan-400 font-bold">•</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-3 p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/25">
              <div className="text-[10px] font-bold text-cyan-300 uppercase mb-1">
                {formattedEvent.secondaryLabel}
              </div>
              <p className="text-xs text-cyan-50/90 leading-relaxed">{formattedEvent.secondaryText}</p>
            </div>

            {selectedEvent.keywords.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {selectedEvent.keywords.map((kw) => (
                  <span
                    key={kw}
                    className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800/80 text-slate-300 border border-slate-700/70"
                  >
                    #{kw}
                  </span>
                ))}
              </div>
            )}

            {renderDeepDiveBar()}
          </div>
        )}

        {/* === MODE 3: CLICKED LOCATION & POLITY + CHRONOLOGICAL FLOW === */}
        {drawerMode === 'location' && clickedLocation && (
          <div>
            <div className="p-3.5 rounded-xl bg-gradient-to-br from-slate-900/90 to-slate-950 border border-cyan-500/25 mb-3">
              <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                <span className="flex items-center gap-1 font-mono-num text-cyan-300">
                  <Compass className="w-3 h-3" />
                  {Math.abs(clickedLocation.lat).toFixed(2)}°{clickedLocation.lat < 0 ? 'S' : 'N'},{' '}
                  {Math.abs(clickedLocation.lng).toFixed(2)}°{clickedLocation.lng < 0 ? 'W' : 'E'}
                </span>
                <span className="font-mono-num">{formatYear(currentYear, selectedMonth)}</span>
              </div>

              <div className="flex items-center gap-2">
                <Crown
                  className="w-5 h-5 shrink-0"
                  style={{ color: clickedLocation.polityInfo?.color || '#38bdf8' }}
                />
                <div>
                  <h2 className="text-base font-extrabold text-white">
                    {clickedLocation.polityNameKo || '해양 · 국경 외 지역'}
                  </h2>
                  {clickedLocation.polityRawName && (
                    <div className="text-[11px] text-slate-400">
                      {clickedLocation.polityRawName}
                      {clickedLocation.subjectTo ? ` · 종속: ${clickedLocation.subjectTo}` : ''}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1 bg-slate-900/80 p-1 rounded-xl border border-slate-800 mb-3.5">
              <button
                onClick={() => setLocationTab('now')}
                className={`py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                  locationTab === 'now'
                    ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/35'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Crown className="w-3.5 h-3.5" />
                그 때 그 곳 정보
              </button>
              <button
                onClick={() => setLocationTab('timeline')}
                className={`py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                  locationTab === 'timeline'
                    ? 'bg-amber-500/25 text-amber-200 border border-amber-400/35'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                이 땅의 역사 흐름 ({clickedLocation.locationTimeline.length})
              </button>
            </div>

            {locationTab === 'now' ? (
              <div className="space-y-3">
                {clickedLocation.polityInfo ? (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-2.5">
                        <div className="text-[10px] text-slate-400">존속 기간</div>
                        <div className="text-xs font-semibold text-slate-100 mt-0.5">
                          {clickedLocation.polityInfo.period}
                        </div>
                      </div>
                      {clickedLocation.polityInfo.capital && (
                        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-2.5">
                          <div className="text-[10px] text-slate-400">주요 수도</div>
                          <div className="text-xs font-semibold text-slate-100 mt-0.5">
                            {clickedLocation.polityInfo.capital}
                          </div>
                        </div>
                      )}
                    </div>

                    <p className="text-xs text-slate-200 leading-relaxed">
                      {clickedLocation.polityInfo.summary}
                    </p>

                    {clickedLocation.polityInfo.notableFigures && (
                      <div>
                        <div className="text-[10px] text-slate-400 mb-1">대표 역사 인물</div>
                        <div className="flex flex-wrap gap-1.5">
                          {clickedLocation.polityInfo.notableFigures.map((fig) => (
                            <span
                              key={fig}
                              className="px-2 py-0.5 rounded-full text-[11px] bg-slate-800 text-amber-200 border border-slate-700"
                            >
                              {fig}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {formatYear(currentYear)} 기준 이 지점은{' '}
                    <strong className="text-white">
                      {clickedLocation.polityNameKo || '해양 또는 기록 외 영역'}
                    </strong>
                    에 속해 있습니다. 상단의 &lsquo;이 땅의 역사 흐름&rsquo; 탭을 누르면 고대부터 2026년까지 이 주변에서 일어난 주요 사건의 연대기를 한눈에 볼 수 있습니다.
                  </p>
                )}

                <div className="pt-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-cyan-300 mb-2">
                    <span>{formatYear(currentYear)} 전후 이 지역 핵심 사건</span>
                    <span className="text-[10px] text-slate-400 font-normal">시간 이동 시 자동 연동</span>
                  </div>
                  {clickedLocation.nearbyEventsAtTime.length > 0 ? (
                    <div className="space-y-1.5">
                      {clickedLocation.nearbyEventsAtTime.slice(0, 8).map((ev) => (
                        <button
                          key={ev.id}
                          onClick={() => onSelectEvent(ev, false)}
                          className="w-full text-left p-2.5 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 transition cursor-pointer"
                        >
                          <div className="flex items-center justify-between text-[10px] font-mono-num text-cyan-300">
                            <span>{formatYear(ev.year, ev.month)}</span>
                            <span>{ev.locationName}</span>
                          </div>
                          <div className="text-xs font-bold text-white mt-0.5">{ev.title}</div>
                          <div className="text-[11px] text-slate-300 mt-1 line-clamp-2">
                            {formatEventForLevel(ev, eduLevel).bodyText}
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-[11px] text-slate-400">
                      {formatYear(currentYear)} 직근 사건이 적습니다.{' '}
                      <button
                        onClick={() => setLocationTab('timeline')}
                        className="text-amber-300 underline cursor-pointer"
                      >
                        이 땅의 전체 역사 흐름 ({clickedLocation.locationTimeline.length}건)
                      </button>
                      에서 전 시대를 탐색하거나 아래 AI 역사 선생님에게 물어보세요.
                    </div>
                  )}
                </div>

                {renderDeepDiveBar()}
              </div>
            ) : (
              <div>
                <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 mb-3 space-y-2">
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    클릭한 이 지역에서 고대부터 현대까지 일어난 사건 연표입니다. 아래{' '}
                    <strong className="text-amber-300">자동 재생</strong> 또는 사건을 누르면 지도가 그 시대로 바로 바뀝니다.
                  </p>

                  {clickedLocation.locationTimeline.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          if (isPlaying) {
                            onTogglePlay();
                          } else {
                            const firstYear = clickedLocation.locationTimeline[0].year;
                            const lastYear =
                              clickedLocation.locationTimeline[clickedLocation.locationTimeline.length - 1]
                                .year;
                            const startFrom =
                              currentYear >= lastYear - 1 ? firstYear : Math.max(firstYear, currentYear);
                            onPlayLocationHistory(startFrom);
                          }
                        }}
                        className={`flex-1 py-1.5 px-2.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                          isPlaying
                            ? 'bg-amber-500/90 hover:bg-amber-400 text-slate-950'
                            : 'bg-cyan-500/25 hover:bg-cyan-500/35 border border-cyan-400/40 text-cyan-100'
                        }`}
                      >
                        {isPlaying ? (
                          <>
                            <Pause className="w-3.5 h-3.5 fill-current" />
                            <span>일시정지</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>이 땅의 역사 재생</span>
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => {
                          const prevIdx = Math.max(0, closestTimelineInfo.idx - 1);
                          const ev = clickedLocation.locationTimeline[prevIdx];
                          if (ev) onPreviewLocationEvent(ev);
                        }}
                        disabled={closestTimelineInfo.idx <= 0}
                        className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-35 transition cursor-pointer flex items-center gap-0.5 text-[11px]"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>이전</span>
                      </button>

                      <button
                        onClick={() => {
                          const nextIdx = Math.min(
                            clickedLocation.locationTimeline.length - 1,
                            closestTimelineInfo.idx + 1
                          );
                          const ev = clickedLocation.locationTimeline[nextIdx];
                          if (ev) onPreviewLocationEvent(ev);
                        }}
                        disabled={closestTimelineInfo.idx >= clickedLocation.locationTimeline.length - 1}
                        className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-35 transition cursor-pointer flex items-center gap-0.5 text-[11px]"
                      >
                        <span>다음</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {clickedLocation.locationTimeline.length === 0 ? (
                  <div className="text-center py-8 text-xs text-slate-400 bg-slate-900/50 rounded-xl border border-slate-800">
                    이 지점 인근에 등록된 주요 사건이 없습니다. 대륙이나 한반도·유럽·중동 등 주요 문명권을 클릭해 보세요.
                  </div>
                ) : (
                  <div className="relative pl-4 border-l border-slate-700/80 space-y-2.5">
                    {clickedLocation.locationTimeline.map((ev, idx) => {
                      const isClosest = idx === closestTimelineInfo.idx;
                      const isNearCurrent =
                        Math.abs(ev.year - currentYear) <= (currentYear < 1500 ? 60 : 15);
                      const cat = CATEGORY_META[ev.category];
                      return (
                        <div
                          key={ev.id}
                          ref={isClosest ? activeTimelineItemRef : null}
                          onClick={() => onPreviewLocationEvent(ev)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onPreviewLocationEvent(ev);
                            }
                          }}
                          className={`relative w-full text-left p-2.5 rounded-xl border transition cursor-pointer ${
                            isClosest
                              ? 'bg-cyan-500/20 border-cyan-400 shadow-lg shadow-cyan-500/10'
                              : isNearCurrent
                              ? 'bg-cyan-500/10 border-cyan-500/35'
                              : 'bg-slate-900/70 border-slate-800 hover:border-slate-600 hover:bg-slate-800/80'
                          }`}
                        >
                          <span
                            className="absolute -left-[21px] top-3.5 w-2.5 h-2.5 rounded-full border-2 border-slate-950"
                            style={{ backgroundColor: isClosest ? '#38bdf8' : cat.color }}
                          />
                          <div className="flex items-center justify-between gap-2 text-[10px]">
                            <span className="font-mono-num font-bold text-cyan-300 flex items-center gap-1.5">
                              {formatYear(ev.year, ev.month)}
                              {isClosest && (
                                <span className="px-1.5 py-0.2 rounded bg-cyan-400 text-slate-950 text-[9px] font-extrabold">
                                  현재 시점
                                </span>
                              )}
                            </span>
                            <span style={{ color: cat.color }}>{cat.label}</span>
                          </div>
                          <div className="text-xs font-bold text-slate-100 mt-0.5 leading-snug">
                            {ev.region === 'korea' ? '🇰🇷 ' : ''}
                            {ev.title}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                            {formatEventForLevel(ev, eduLevel).bodyText}
                          </div>
                          <div className="mt-1.5 flex items-center justify-between text-[10px]">
                            <span className="text-slate-500">클릭하면 이 연도로 지도 이동</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectEvent(ev, true);
                              }}
                              className="px-2 py-0.5 rounded bg-cyan-500/15 hover:bg-cyan-500/30 text-cyan-300 font-semibold transition cursor-pointer"
                            >
                              상세 · AI →
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* === MODE 4: YEAR / MONTH CHRONICLE FEED === */}
        {drawerMode === 'feed' && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                <span>
                  {selectedMonth !== null
                    ? `${formatYear(currentYear, selectedMonth)} 전 세계 사건`
                    : `${formatYear(currentYear)} 전후 주요 사건`}
                </span>
              </div>
              <span className="text-[11px] font-mono-num px-2 py-0.5 rounded-full bg-slate-800 text-cyan-300">
                {activeEvents.length}건
              </span>
            </div>

            {activeEvents.length === 0 ? (
              <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800 text-center space-y-2">
                <p className="text-xs text-slate-300">
                  {selectedMonth !== null
                    ? `${formatYear(currentYear, selectedMonth)}에 정확히 기록된 대표 사건이 없습니다.`
                    : '이 시점 주변에 표시할 필터 조건의 사건이 없습니다.'}
                </p>
                <p className="text-[11px] text-slate-400">
                  지도 위 아무 나라나 지역을 클릭해 국경선과 그 땅의 전체 역사 흐름을 살펴보거나, 아래 AI 역사 선생님에게 물어보세요!
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {activeEvents.slice(0, 24).map((ev) => {
                  const cat = CATEGORY_META[ev.category];
                  const fmt = formatEventForLevel(ev, eduLevel);
                  return (
                    <button
                      key={ev.id}
                      onClick={() => onSelectEvent(ev, false)}
                      className="w-full text-left p-3 rounded-xl bg-slate-900/75 hover:bg-slate-800/90 border border-slate-800 hover:border-cyan-400/40 transition group cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 text-[10px] mb-1">
                        <span
                          className="px-1.5 py-0.5 rounded font-semibold"
                          style={{ color: cat.color, backgroundColor: cat.bg }}
                        >
                          {cat.label}
                        </span>
                        {ev.region === 'korea' && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                            🇰🇷 한국사
                          </span>
                        )}
                        <span className="ml-auto font-mono-num text-cyan-300 font-semibold">
                          {formatYear(ev.year, ev.month)}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-slate-100 group-hover:text-cyan-200 transition leading-snug">
                        {ev.title}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                        {fmt.bodyText}
                      </div>
                      <div className="flex items-center justify-between mt-2 text-[10px] text-slate-500">
                        <span className="flex items-center gap-1 truncate max-w-[62%]">
                          <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                          <span className="truncate">
                            {eduLevel === 'middle' ? fmt.curriculumUnit : ev.locationName}
                          </span>
                        </span>
                        <span className="text-cyan-400/80 group-hover:text-cyan-300 font-medium shrink-0">
                          {eduLevel === 'elementary' ? '음성·이야기 →' : '자세히 · AI →'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {renderDeepDiveBar()}
          </div>
        )}
      </div>
    </aside>
  );
};
