import type { EduLevel, HistoricalEvent, WorldviewMode } from '../types/history';
import { ALL_EVENTS, formatYear } from '../data/events';
import { formatEventForLevel } from '../utils/eduFormatter';

const STORAGE_KEY = 'chrono_atlas_gemini_api_key';
const PROXY_URL_KEY = 'chrono_atlas_ai_proxy_url';

// Commercial deployments can bake in VITE_AI_PROXY_URL (Cloudflare Worker / Vercel Edge)
// so parents & kids never need an API key at all!
const ENV_PROXY_URL = (import.meta.env.VITE_AI_PROXY_URL as string | undefined) || '';

export function getStoredGeminiKey(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveGeminiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (trimmed) localStorage.setItem(STORAGE_KEY, trimmed);
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getAiProxyUrl(): string {
  try {
    return localStorage.getItem(PROXY_URL_KEY) || ENV_PROXY_URL;
  } catch {
    return ENV_PROXY_URL;
  }
}

export function saveAiProxyUrl(url: string): void {
  try {
    const trimmed = url.trim();
    if (trimmed) localStorage.setItem(PROXY_URL_KEY, trimmed);
    else localStorage.removeItem(PROXY_URL_KEY);
  } catch {
    // Ignore
  }
}

export function hasLiveAiConnection(): boolean {
  return getAiProxyUrl().length > 0 || getStoredGeminiKey().length > 0;
}

export function buildGoogleSearchUrl(query: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

export function buildWikipediaUrl(query: string): string {
  return `https://ko.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(query)}`;
}

export function buildGeminiWebPrompt(subject: string, contextText: string, eduLevel: EduLevel): string {
  const tone =
    eduLevel === 'elementary'
      ? '초등학생이 재미있게 이해할 수 있도록 쉬운 말과 비유, 동화 같은 이야기체로'
      : eduLevel === 'middle'
      ? '중학생 내신과 한국사능력검정시험(한능검)에 바로 쓸 수 있도록 핵심 단원·인과관계·관련 사료·기출 포인트 중심으로'
      : '역사 전문가로서 깊이 있고 흥미롭게';
  return `${tone} "${subject}"에 대해 설명해줘.\n\n[배경 정보]\n${contextText}\n\n다음 항목으로 정리해줘:\n1. 핵심 배경과 전개 과정\n2. 같은 시기 세계사 및 한국사에서는 무슨 일이 있었는지 비교\n3. 이후 역사에 남긴 결정적 영향과 꼭 기억할 포인트`;
}

export async function openGeminiWebWithPrompt(prompt: string): Promise<boolean> {
  let copied = false;
  try {
    await navigator.clipboard.writeText(prompt);
    copied = true;
  } catch {
    copied = false;
  }
  window.open('https://gemini.google.com/app', '_blank', 'noopener,noreferrer');
  return copied;
}

export interface GeminiChatMessage {
  role: 'user' | 'model';
  text: string;
}

/**
 * Calls Google Gemini API directly (BYOK) or via commercial server proxy (zero key needed for users).
 */
export async function askGeminiDirect(
  apiKey: string,
  systemInstruction: string,
  history: GeminiChatMessage[]
): Promise<string> {
  const proxyUrl = getAiProxyUrl();
  if (proxyUrl) {
    const res = await fetch(proxyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ systemInstruction, history }),
    });
    if (!res.ok) {
      throw new Error(`AI 선생님 서버 응답 오류 (HTTP ${res.status})`);
    }
    const data = await res.json();
    if (data?.text) return data.text;
    throw new Error('AI 선생님 응답이 비어 있습니다.');
  }

  const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
  const payload = {
    system_instruction: {
      parts: [{ text: systemInstruction }],
    },
    contents: history.map((m) => ({
      role: m.role,
      parts: [{ text: m.text }],
    })),
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 1400,
    },
  };

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey.trim(),
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errJson = await res.json();
      detail = errJson?.error?.message || detail;
    } catch {
      // ignore
    }
    throw new Error(detail);
  }

  const data = await res.json();
  const text: string | undefined = data?.candidates?.[0]?.content?.parts
    ?.map((p: { text?: string }) => p.text || '')
    .join('');

  if (!text) {
    throw new Error('Gemini 응답이 비어 있습니다.');
  }
  return text;
}

/**
 * Built-in Instant Local History Teacher (works even offline / before deploying paid AI server proxy!)
 * Synthesizes age-appropriate explanations, contemporaneous Korea<->World comparisons, and mini-quizzes
 * directly from our 500+ curated historical database so kids NEVER hit an error wall!
 */
export function generateBuiltInTeacherReply(params: {
  question: string;
  event?: HistoricalEvent | null;
  year: number;
  subject: string;
  eduLevel: EduLevel;
  worldview: WorldviewMode;
}): string {
  const { question, event, year, subject, eduLevel, worldview } = params;
  const qLower = question.toLowerCase();

  // Find contemporaneous Korea & World events near `year`
  const pool = ALL_EVENTS.filter((e) => !e.worldviewOnly || e.worldviewOnly === worldview);
  const windowY = year < 0 ? 180 : year < 1500 ? 60 : 12;
  const nearbyKorea = pool
    .filter((e) => e.region === 'korea' && e.id !== event?.id && Math.abs(e.year - year) <= windowY)
    .sort((a, b) => Math.abs(a.year - year) - Math.abs(b.year - year))
    .slice(0, 3);
  const nearbyWorld = pool
    .filter((e) => e.region !== 'korea' && e.id !== event?.id && Math.abs(e.year - year) <= windowY)
    .sort((a, b) => Math.abs(a.year - year) - Math.abs(b.year - year))
    .slice(0, 3);

  // 1) Contemporaneous comparison request
  if (qLower.includes('다른 나라') || qLower.includes('동시대') || qLower.includes('한국은') || qLower.includes('세계는')) {
    const krList =
      nearbyKorea.length > 0
        ? nearbyKorea.map((e) => `• ${formatYear(e.year, e.month)} — ${e.title}`).join('\n')
        : '• 이 시기와 정확히 겹치는 다른 한국사 사건을 타임라인에서 좌우로 넘겨 확인해 보세요!';
    const wList =
      nearbyWorld.length > 0
        ? nearbyWorld.map((e) => `• ${formatYear(e.year, e.month)} — ${e.title} (${e.locationName})`).join('\n')
        : '• 전 세계 지도를 축소하면 같은 시대 주변 제국들의 변화를 한눈에 볼 수 있어요!';

    return eduLevel === 'elementary'
      ? `🌍 같은 시기(${formatYear(year)} 무렵)에 세계와 우리나라에서는 이런 일이 있었어요!\n\n🇰🇷 우리나라에서는:\n${krList}\n\n🌐 다른 나라에서는:\n${wList}\n\n💡 지도를 축소해서 두 곳을 같이 비교해 보면 역사가 훨씬 재밌게 연결된답니다!`
      : `📘 [${formatYear(year)} 전후 동시대 한국사·세계사 연표 비교]\n\n🇰🇷 한국사 흐름:\n${krList}\n\n🌍 세계사 흐름:\n${wList}\n\n※ 한능검·내신에서는 같은 세기 동아시아·세계사 사건의 선후 관계를 함께 묻는 문제가 자주 출제됩니다.`;
  }

  // 2) Quiz request
  if (qLower.includes('퀴즈') || qLower.includes('문제')) {
    if (event) {
      return `🎯 즉석 역사 선생님 퀴즈!\n\n문제: "${event.summary.slice(0, 72)}..."\n이 사건은 어느 시대에, 어디에서 일어났을까요?\n\n① 시기 힌트: ${formatYear(event.year, event.month)}\n② 장소 힌트: ${event.locationName} (${event.polity || '역사 무대'})\n③ 핵심 키워드: ${event.keywords.slice(0, 3).join(', ')}\n\n👉 정답은 바로 **${event.title}**! 상단의 [🎮 탐험 · 도감] 버튼을 누르면 경험치와 인물 카드를 받는 진짜 퀴즈 아레나에 도전할 수 있어요!`;
    }
  }

  // 3) Exam / Primary Source / Story request
  if (event) {
    const formatted = formatEventForLevel(event, eduLevel);
    if (eduLevel === 'elementary') {
      return `🧑‍🏫 안녕! AI 역사 선생님이 쉽게 들려줄게!\n\n📖 **${event.title}** (${formatYear(event.year, event.month)})\n${formatted.bodyText}\n\n⭐ **왜 중요할까?**\n${formatted.secondaryText}\n\n🌍 **그때 다른 나라에서는?**\n${
        nearbyWorld[0]
          ? `같은 무렵 ${nearbyWorld[0].locationName}에서는 "${nearbyWorld[0].title}" 일이 일어나고 있었어요!`
          : `세계 지도를 축소해 보면 같은 시대 여러 나라들의 모습을 같이 볼 수 있답니다!`
      }\n\n(💡 상단 [AI 설정]에서 Gemini 서버/키를 연결하면 어떤 자유 질문이든 실시간 AI 대화가 가능해집니다!)`;
    }

    return `📘 **[내장 AI 역사 선생님 · 시험 핵심 브리핑]**\n\n• **단원**: ${formatted.curriculumUnit}\n• **사건/시기**: ${event.title} (${formatYear(event.year, event.month, event.day)})\n• **핵심 출제 포인트**:\n${formatted.examPoints.map((p) => `  - ${p}`).join('\n')}${
      formatted.primarySource ? `\n\n📜 **대표 사료**:\n"${formatted.primarySource}"` : ''
    }\n\n🔗 **동시대 연계 연표**:\n${
      [...nearbyKorea.slice(0, 2), ...nearbyWorld.slice(0, 2)]
        .map((e) => `  - ${formatYear(e.year)} ${e.title}`)
        .join('\n') || '  - 좌우 타임라인으로 전후 사건을 확인하세요.'
    }\n\n(💡 상단 [AI 설정]에서 Gemini 서버/API 키를 연결하면 심층 서술형 첨삭과 무제한 자유 질의응답을 이용할 수 있습니다.)`;
  }

  return `🧑‍🏫 **${subject}** 역사 선생님 브리핑!\n\n${formatYear(year)} 전후 핵심 흐름:\n${
    [...nearbyKorea.slice(0, 2), ...nearbyWorld.slice(0, 2)]
      .map((e) => `• ${formatYear(e.year, e.month)} — ${e.title}`)
      .join('\n') || '지도의 사건 마커나 나라를 클릭해 더 자세히 탐험해 보세요!'
  }\n\n💡 더 깊은 자유 질문은 [AI 설정]에서 Gemini 서버/키를 연결하거나 [Gemini 웹 질문] 버튼을 바로 누르실 수 있어요!`;
}
