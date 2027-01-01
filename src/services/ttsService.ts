/**
 * Browser Web Speech API Korean TTS service for elementary & middle-school audio narration.
 * Works 100% free with zero API cost, selecting the most natural Korean voice available.
 */

let currentUtterance: SpeechSynthesisUtterance | null = null;

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeaking(): void {
  if (!isTtsSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
  currentUtterance = null;
}

function pickKoreanVoice(): SpeechSynthesisVoice | null {
  if (!isTtsSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  const koVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('ko'));
  if (koVoices.length === 0) return null;
  // Prefer natural Google/Microsoft neural Korean voices if present
  const preferred =
    koVoices.find((v) => /sunhi|injoon|google|yuna|sora|natural|online/i.test(v.name)) ||
    koVoices[0];
  return preferred;
}

export function speakKorean(
  text: string,
  options?: {
    rate?: number;
    pitch?: number;
    onStart?: () => void;
    onEnd?: () => void;
  }
): void {
  if (!isTtsSupported()) return;
  stopSpeaking();

  const clean = text
    .replace(/[#*_`>]/g, '')
    .replace(/\([^)]*[A-Za-z]{3,}[^)]*\)/g, '') // skip English parentheticals when reading aloud in Korean
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return;

  const utt = new SpeechSynthesisUtterance(clean);
  utt.lang = 'ko-KR';
  utt.rate = options?.rate ?? 0.98;
  utt.pitch = options?.pitch ?? 1.04;

  const voice = pickKoreanVoice();
  if (voice) utt.voice = voice;

  utt.onstart = () => options?.onStart?.();
  utt.onend = () => {
    currentUtterance = null;
    options?.onEnd?.();
  };
  utt.onerror = () => {
    currentUtterance = null;
    options?.onEnd?.();
  };

  currentUtterance = utt;
  window.speechSynthesis.speak(utt);
}

export function isCurrentlySpeaking(): boolean {
  if (!isTtsSupported()) return false;
  return window.speechSynthesis.speaking || currentUtterance !== null;
}
