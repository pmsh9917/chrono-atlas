import React, { useState } from 'react';
import { X, Sparkles, KeyRound, CheckCircle2, Trash2, Keyboard, ExternalLink } from 'lucide-react';
import { getStoredGeminiKey, saveGeminiKey } from '../services/geminiService';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  onKeyUpdated: (hasKey: boolean) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ open, onClose, onKeyUpdated }) => {
  const [apiKey, setApiKey] = useState(getStoredGeminiKey());
  const [savedNotice, setSavedNotice] = useState(false);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveGeminiKey(apiKey);
    onKeyUpdated(apiKey.trim().length > 0);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleClear = () => {
    setApiKey('');
    saveGeminiKey('');
    onKeyUpdated(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="atlas-glass rounded-2xl w-full max-w-lg p-6 border border-cyan-500/30 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-cyan-300" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Gemini AI 심층 해설 설정</h2>
              <p className="text-xs text-slate-400">API 키가 없어도 Gemini 웹 · 구글 검색 바로가기는 언제든 작동합니다.</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          <label className="block">
            <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5 mb-1.5">
              <KeyRound className="w-3.5 h-3.5 text-cyan-400" />
              Google Gemini API Key (선택 사항)
            </span>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full bg-slate-900/90 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-mono-num text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </label>

          <p className="text-[11px] text-slate-400 leading-relaxed">
            입력하신 API 키는 현재 브라우저의 로컬 저장소(localStorage)에만 보관되며, 앱 안에서 사건/국가 심층 해설을 요청할 때 Google Gemini API로만 직접 전송됩니다.{' '}
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan-300 hover:underline inline-flex items-center gap-0.5"
            >
              Google AI Studio에서 무료 키 발급
              <ExternalLink className="w-3 h-3" />
            </a>
          </p>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition cursor-pointer"
            >
              저장하기
            </button>
            {apiKey && (
              <button
                type="button"
                onClick={handleClear}
                className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-rose-500/20 hover:text-rose-300 text-slate-300 text-xs flex items-center gap-1 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                삭제
              </button>
            )}
          </div>

          {savedNotice && (
            <div className="flex items-center gap-1.5 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2">
              <CheckCircle2 className="w-4 h-4" />
              저장되었습니다! 이제 사건·국가 카드에서 바로 앱 내 Gemini 심층 해설을 이용할 수 있습니다.
            </div>
          )}
        </form>

        {/* Keyboard Shortcuts */}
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
