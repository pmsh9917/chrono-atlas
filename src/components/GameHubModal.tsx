import React, { useState, useMemo } from 'react';
import {
  X,
  Trophy,
  Compass,
  HelpCircle,
  Sparkles,
  CheckCircle2,
  Lock,
  Volume2,
  VolumeX,
  Flame,
  ArrowRight,
  MapPin,
} from 'lucide-react';
import type {
  EduLevel,
  WorldviewMode,
  PlayerProgress,
  MapQuest,
  HistoricalEvent,
} from '../types/history';
import { MAP_QUESTS, QUIZ_QUESTIONS, COLLECTIBLE_CARDS } from '../data/questsAndQuizzes';
import { ALL_EVENTS } from '../data/events';
import { getLevelInfo } from '../services/progressService';
import { speakKorean, stopSpeaking, isTtsSupported } from '../services/ttsService';

interface GameHubModalProps {
  open: boolean;
  initialTab?: 'quests' | 'quiz' | 'cards';
  eduLevel: EduLevel;
  worldview: WorldviewMode;
  progress: PlayerProgress;
  activeQuestId: string | null;
  onClose: () => void;
  onStartQuest: (quest: MapQuest) => void;
  onSolveQuiz: (quizId: string, rewardXp: number) => void;
  onJumpToEvent: (ev: HistoricalEvent) => void;
}

export const GameHubModal: React.FC<GameHubModalProps> = ({
  open,
  initialTab = 'quests',
  eduLevel,
  worldview,
  progress,
  activeQuestId,
  onClose,
  onStartQuest,
  onSolveQuiz,
  onJumpToEvent,
}) => {
  const [tab, setTab] = useState<'quests' | 'quiz' | 'cards'>(initialTab);
  const [quizFilter, setQuizFilter] = useState<'elementary' | 'middle'>(
    eduLevel === 'middle' ? 'middle' : 'elementary'
  );
  const [quizIndex, setQuizIndex] = useState(0);
  const [pickedChoice, setPickedChoice] = useState<number | null>(null);
  const [combo, setCombo] = useState(0);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const visibleQuests = useMemo(
    () => MAP_QUESTS.filter((q) => !q.worldviewOnly || q.worldviewOnly === worldview),
    [worldview]
  );

  const visibleQuizzes = useMemo(
    () =>
      QUIZ_QUESTIONS.filter(
        (q) => q.level === quizFilter && (!q.worldviewOnly || q.worldviewOnly === worldview)
      ),
    [quizFilter, worldview]
  );

  const visibleCards = useMemo(
    () => COLLECTIBLE_CARDS.filter((c) => worldview === 'creation' || c.region !== 'bible'),
    [worldview]
  );

  if (!open) return null;

  const levelInfo = getLevelInfo(progress.xp);
  const currentQuiz = visibleQuizzes[quizIndex % Math.max(1, visibleQuizzes.length)];
  const isAnswered = pickedChoice !== null;
  const isCorrect = isAnswered && currentQuiz && pickedChoice === currentQuiz.answerIndex;

  const handleToggleSpeak = (id: string, text: string) => {
    if (speakingId === id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(id);
    speakKorean(text, {
      onEnd: () => setSpeakingId(null),
    });
  };

  const handleAnswerChoice = (idx: number) => {
    if (isAnswered || !currentQuiz) return;
    setPickedChoice(idx);
    if (idx === currentQuiz.answerIndex) {
      setCombo((c) => c + 1);
      onSolveQuiz(currentQuiz.id, currentQuiz.rewardXp);
    } else {
      setCombo(0);
    }
  };

  const handleNextQuiz = () => {
    stopSpeaking();
    setSpeakingId(null);
    setPickedChoice(null);
    setQuizIndex((i) => (i + 1) % Math.max(1, visibleQuizzes.length));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-3 md:p-6">
      <div className="atlas-glass rounded-3xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden border border-cyan-400/35 shadow-2xl">
        {/* Header with Level / XP / Streak */}
        <div className="px-5 py-4 border-b border-slate-800/90 bg-gradient-to-r from-cyan-950/60 via-slate-950/80 to-amber-950/40 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400/30 to-cyan-500/30 border border-amber-400/40 flex items-center justify-center text-xl">
              🏆
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm md:text-base font-extrabold text-white">
                  Lv.{levelInfo.level} {levelInfo.rankTitle}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-orange-500/20 border border-orange-400/40 text-orange-300 text-[11px] font-bold flex items-center gap-1">
                  <Flame className="w-3 h-3" />
                  {progress.streakDays}일째 탐험
                </span>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <div className="w-36 h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 to-amber-400 transition-all"
                    style={{ width: `${levelInfo.pct}%` }}
                  />
                </div>
                <span className="text-[11px] font-mono-num text-cyan-300">
                  {progress.xp} XP · 카드 {progress.unlockedCardIds.length}/{visibleCards.length}장
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              stopSpeaking();
              onClose();
            }}
            className="w-9 h-9 rounded-xl bg-slate-800/80 hover:bg-slate-700 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 pt-3 pb-2 border-b border-slate-800/80 flex gap-2 bg-slate-950/50">
          <button
            onClick={() => setTab('quests')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              tab === 'quests'
                ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/45'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Compass className="w-4 h-4" />
            지도 탐험 미션 ({progress.completedQuestIds.length}/{visibleQuests.length})
          </button>

          <button
            onClick={() => setTab('quiz')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              tab === 'quiz'
                ? 'bg-amber-500/25 text-amber-200 border border-amber-400/45'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            퀴즈 아레나 (초등 · 한능검)
          </button>

          <button
            onClick={() => setTab('cards')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
              tab === 'cards'
                ? 'bg-purple-500/25 text-purple-200 border border-purple-400/45'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Trophy className="w-4 h-4" />
            역사 인물 도감 ({progress.unlockedCardIds.length}/{visibleCards.length})
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* === TAB 1: MAP QUESTS === */}
          {tab === 'quests' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-300">
                미션을 선택하면 지도가 그 시대로 순간이동합니다! 지도 위 빛나는 사건 마커를 직접 찾아 클릭해 미션을 클리어하고 <strong className="text-amber-300">희귀 역사 인물 카드</strong>를 모으세요!
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {visibleQuests.map((q) => {
                  const done = progress.completedQuestIds.includes(q.id);
                  const active = activeQuestId === q.id;
                  const rewardCard = COLLECTIBLE_CARDS.find((c) => c.id === q.rewardCardId);

                  return (
                    <div
                      key={q.id}
                      className={`rounded-2xl p-4 border transition flex flex-col justify-between gap-3 ${
                        done
                          ? 'bg-emerald-950/25 border-emerald-500/40'
                          : active
                          ? 'bg-cyan-950/40 border-cyan-400 shadow-lg shadow-cyan-500/15'
                          : 'bg-slate-900/75 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5" />
                            +{q.rewardXp} XP · 뱃지 [{q.badgeName}]
                          </span>
                          {done && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              완료!
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-extrabold text-white">{q.title}</h3>
                        <p className="text-xs text-slate-400 mt-1">{q.subtitle}</p>
                        {rewardCard && (
                          <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/80 border border-slate-800 text-[11px] text-slate-200">
                            <span>{rewardCard.emoji}</span>
                            <span>
                              보상 카드: <strong className="text-amber-300">{rewardCard.name}</strong> ({rewardCard.rarity})
                            </span>
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => {
                          onStartQuest(q);
                          onClose();
                        }}
                        className={`w-full py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                          done
                            ? 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                            : 'bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-400 hover:to-blue-400 text-slate-950'
                        }`}
                      >
                        <Compass className="w-4 h-4" />
                        <span>{done ? '다시 탐험하기' : active ? '진행 중인 미션 계속하기' : '지도로 탐험 출발! 🚀'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* === TAB 2: QUIZ ARENA === */}
          {tab === 'quiz' && currentQuiz && (
            <div className="max-w-2xl mx-auto space-y-4">
              {/* Level Toggle + Combo */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
                  <button
                    onClick={() => {
                      setQuizFilter('elementary');
                      setQuizIndex(0);
                      setPickedChoice(null);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                      quizFilter === 'elementary'
                        ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    🎒 초등 이야기 퀴즈
                  </button>
                  <button
                    onClick={() => {
                      setQuizFilter('middle');
                      setQuizIndex(0);
                      setPickedChoice(null);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                      quizFilter === 'middle'
                        ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    📘 중등·한능검 사료 기출
                  </button>
                </div>

                <div className="flex items-center gap-2 text-xs font-mono-num">
                  {combo >= 2 && (
                    <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 font-extrabold border border-amber-400/40">
                      🔥 {combo}연속 정답!
                    </span>
                  )}
                  <span className="text-slate-400">
                    문제 {(quizIndex % visibleQuizzes.length) + 1} / {visibleQuizzes.length}
                  </span>
                </div>
              </div>

              {/* Quiz Card */}
              <div className="rounded-2xl bg-slate-900/85 border border-slate-700/80 p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-[11px] font-bold">
                    {currentQuiz.eraLabel} · +{currentQuiz.rewardXp} XP
                  </span>
                  {isTtsSupported() && (
                    <button
                      onClick={() =>
                        handleToggleSpeak(
                          currentQuiz.id,
                          `${currentQuiz.sourceText ? `사료: ${currentQuiz.sourceText}. ` : ''}${currentQuiz.question}`
                        )
                      }
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] flex items-center gap-1 cursor-pointer"
                    >
                      {speakingId === currentQuiz.id ? (
                        <VolumeX className="w-3.5 h-3.5 text-amber-300" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5 text-cyan-300" />
                      )}
                      <span>문제 듣기</span>
                    </button>
                  )}
                </div>

                {currentQuiz.sourceText && (
                  <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-100 leading-relaxed">
                    <div className="text-[10px] font-bold text-amber-300 mb-1">📜 제시 사료</div>
                    &ldquo;{currentQuiz.sourceText}&rdquo;
                  </div>
                )}

                <h3 className="text-base font-extrabold text-white leading-relaxed">
                  {currentQuiz.question}
                </h3>

                <div className="space-y-2">
                  {currentQuiz.choices.map((ch, idx) => {
                    const isPicked = pickedChoice === idx;
                    const isAns = idx === currentQuiz.answerIndex;
                    let cls =
                      'bg-slate-950/70 border-slate-700/80 text-slate-100 hover:border-cyan-400/60 hover:bg-slate-800/80';
                    if (isAnswered) {
                      if (isAns) cls = 'bg-emerald-500/25 border-emerald-400 text-emerald-100 font-bold';
                      else if (isPicked) cls = 'bg-rose-500/25 border-rose-400 text-rose-100';
                      else cls = 'bg-slate-950/40 border-slate-800 text-slate-500';
                    }
                    return (
                      <button
                        key={idx}
                        onClick={() => handleAnswerChoice(idx)}
                        disabled={isAnswered}
                        className={`w-full text-left px-4 py-3 rounded-xl border text-xs md:text-sm transition cursor-pointer flex items-center gap-3 ${cls}`}
                      >
                        <span className="w-6 h-6 rounded-full bg-slate-800/90 text-slate-200 font-mono-num text-xs flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span>{ch}</span>
                      </button>
                    );
                  })}
                </div>

                {isAnswered && (
                  <div
                    className={`p-4 rounded-xl border space-y-2.5 ${
                      isCorrect
                        ? 'bg-emerald-950/40 border-emerald-500/40'
                        : 'bg-rose-950/40 border-rose-500/40'
                    }`}
                  >
                    <div className="text-sm font-extrabold text-white">
                      {isCorrect ? '🎉 정답입니다! 경험치를 획득했어요!' : '💡 아쉽지만 오답이에요! 해설을 확인해 보세요.'}
                    </div>
                    <p className="text-xs text-slate-200 leading-relaxed">{currentQuiz.explanation}</p>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        onClick={handleNextQuiz}
                        className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>다음 문제 풀기</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>

                      {currentQuiz.relatedEventId && (
                        <button
                          onClick={() => {
                            const ev = ALL_EVENTS.find((e) => e.id === currentQuiz.relatedEventId);
                            if (ev) {
                              onJumpToEvent(ev);
                              onClose();
                            }
                          }}
                          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          <span>지도에서 직접 확인하기</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* === TAB 3: COLLECTIBLE CARDS ALBUM === */}
          {tab === 'cards' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-300">
                탐험 미션을 클리어하거나 퀴즈를 풀고 역사 사건을 발견할 때마다 영웅 카드가 해금됩니다! 해금된 카드는 음성으로도 들을 수 있어요.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {visibleCards.map((card) => {
                  const unlocked = progress.unlockedCardIds.includes(card.id);
                  const bio = eduLevel === 'elementary' ? card.bioElementary : card.bioMiddle;
                  return (
                    <div
                      key={card.id}
                      className={`rounded-2xl p-4 border relative overflow-hidden transition ${
                        unlocked
                          ? 'bg-gradient-to-br from-slate-900 via-slate-900/95 to-slate-950 border-slate-700'
                          : 'bg-slate-950/70 border-slate-800/80 opacity-70'
                      }`}
                      style={
                        unlocked
                          ? { boxShadow: `0 0 28px ${card.color}22`, borderColor: `${card.color}66` }
                          : undefined
                      }
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="w-11 h-11 rounded-2xl bg-slate-800/90 flex items-center justify-center text-2xl border border-slate-700">
                          {unlocked ? card.emoji : <Lock className="w-5 h-5 text-slate-500" />}
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold font-mono-num ${
                            card.rarity === 'SSR'
                              ? 'bg-amber-400/20 text-amber-300 border border-amber-400/50'
                              : card.rarity === 'SR'
                              ? 'bg-purple-400/20 text-purple-300 border border-purple-400/50'
                              : 'bg-cyan-400/20 text-cyan-300 border border-cyan-400/50'
                          }`}
                        >
                          {card.rarity}
                        </span>
                      </div>

                      <div className="text-sm font-extrabold text-white">
                        {unlocked ? card.name : '??? (미획득 영웅)'}
                      </div>
                      <div className="text-[11px] text-cyan-300 font-medium">
                        {card.title} · {card.era}
                      </div>

                      {unlocked ? (
                        <>
                          <div className="mt-2 p-2 rounded-lg bg-slate-950/70 border border-slate-800 text-[11px] italic text-amber-200">
                            &ldquo;{card.quote}&rdquo;
                          </div>
                          <p className="mt-2 text-xs text-slate-300 leading-relaxed">{bio}</p>
                          {isTtsSupported() && (
                            <button
                              onClick={() =>
                                handleToggleSpeak(card.id, `${card.name}, ${card.title}. ${bio}`)
                              }
                              className="mt-2.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-200 text-[11px] inline-flex items-center gap-1 cursor-pointer"
                            >
                              {speakingId === card.id ? (
                                <VolumeX className="w-3.5 h-3.5 text-amber-300" />
                              ) : (
                                <Volume2 className="w-3.5 h-3.5" />
                              )}
                              <span>카드 음성 듣기</span>
                            </button>
                          )}
                        </>
                      ) : (
                        <div className="mt-3 text-[11px] text-slate-400 bg-slate-900/70 rounded-lg p-2">
                          🔓 획득 방법: {card.unlockHint}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
