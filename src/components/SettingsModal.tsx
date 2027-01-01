import React, { useState } from 'react';
import { X, Sparkles, KeyRound, CheckCircle2, Trash2, Keyboard, ExternalLink, Server } from 'lucide-react';
import {
  getStoredGeminiKey,
  saveGeminiKey,
  getAiProxyUrl,
  saveAiProxyUrl,
  hasLiveAiConnection,
} from '../services/geminiService';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  onKeyUpdated: (hasLiveAi: boolean) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ open, onClose, onKeyUpdated }) => {
  const [apiKey, setApiKey] = useState(getStoredGeminiKey());
  const [proxyUrl, setProxyUrl] = useState(getAiProxyUrl());
  const [savedNotice, setSavedNotice] = useState(false);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveGeminiKey(apiKey);
    saveAiProxyUrl(proxyUrl);
    onKeyUpdated(hasLiveAiConnection());
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2400);
  };

  const handleClear = () => {
    setApiKey('');
    setProxyUrl('');
    saveGeminiKey('');
    saveAiProxyUrl('');
    onKeyUpdated(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="atlas-glass rounded-2xl w-full max-w-lg p-6 border border-cyan-500/30 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-cyan-300" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">내장 AI 역사 선생님 설정</h2>
              <p className="text-xs text-slate-400">
                키가 없어도 내장 역사 선생님 · TTS 음성 · Gemini 웹 바로가기가 기본 작동합니다.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3.5">
          {/* Commercial Proxy Server URL */}
          <label className="block">
            <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5 mb-1">
              <Server className="w-3.5 h-3.5 text-emerald-400" />
              상용 AI 선생님 프록시 서버 URL (선택 · CloudFlare Worker)
            </span>
            <input
              type="url"
              value={proxyUrl}
              onChange={(e) => setProxyUrl(e.target.value)}
              placeholder="https://chrono-ai.your-domain.workers.dev"
              className="w-full bg-slate-900/90 border border-slate-700 rounded-xl px-3.5 py-2 text-xs font-mono-num text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
            />
            <span className="block text-[10px] text-slate-400 mt-1">
              프로젝트의 <code className="text-cyan-300">worker/gemini-proxy.ts</code>를 배포하면 학부모·학생이 API 키 없이 바로 실시간 Gemini 2.5 Flash AI 선생님을 사용할 수 있습니다 (질문당 약 0.5~1원).
            </span>
          </label>

          {/* Direct Gemini API Key */}
          <label className="block">
            <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5 mb-1">
              <KeyRound className="w-3.5 h-3.5 text-cyan-400" />
              또는 개인 Google Gemini API Key 직접 입력
            </span>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full bg-slate-900/90 border border-slate-700 rounded-xl px-3.5 py-2 text-xs font-mono-num text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
            <span className="block text-[10px] text-slate-400 mt-1">
              브라우저 로컬 저장소에만 보관되며 요청 시 Google 공식 API 헤더로만 전송됩니다.{' '}
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-300 hover:underline inline-flex items-center gap-0.5"
              >
                Google AI Studio 무료 키 발급
                <ExternalLink className="w-3 h-3" />
              </a>
            </span>
          </label>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition cursor-pointer"
            >
              저장하기
            </button>
            {(apiKey || proxyUrl) && (
              <button
                type="button"
                onClick={handleClear}
                className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-rose-500/20 hover:text-rose-300 text-slate-300 text-xs flex items-center gap-1 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                초기화
              </button>
            )}
          </div>

          {savedNotice && (
            <div className="flex items-center gap-1.5 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2">
              <CheckCircle2 className="w-4 h-4" />
              저장되었습니다! 이제 실시간 Gemini AI 역사 선생님이 연령대에 맞춰 답변합니다.
            </div>
          )}
        </form>

        <div className="mt-5 pt-4 border-t border-slate-800">
          <div className="text-xs font-semibold text-slate-300 flex items-center gap-1.5 mb-2.5">
            <Keyboard className="w-3.5 h-3.5 text-cyan-400" />
            단축키 안내
          </div>
          <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400">
            <div className="flex items-center justify-between bg-slate-900/60 px-2.5 py-1.5 rounded-lg">
              <span>재생 / 일시정지</span>
              <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 font-mono-num">Space</kbd>
            </div>
            <div className="flex items-center justify-between bg-slate-900/60 px-2.5 py-1.5 rounded-lg">
              <span>시간 앞/뒤 이동</span>
              <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 font-mono-num">← / →</kbd>
            </div>
            <div className="flex items-center justify-between bg-slate-900/60 px-2.5 py-1.5 rounded-lg">
              <span>한반도 집중 보기</span>
              <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 font-mono-num">K</kbd>
            </div>
            <div className="flex items-center justify-between bg-slate-900/60 px-2.5 py-1.5 rounded-lg">
              <span>전 세계 보기</span>
              <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 font-mono-num">G</kbd>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
