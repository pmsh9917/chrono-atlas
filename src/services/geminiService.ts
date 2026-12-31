const STORAGE_KEY = 'chrono_atlas_gemini_api_key';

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

export function buildGoogleSearchUrl(query: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

export function buildWikipediaUrl(query: string): string {
  return `https://ko.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(query)}`;
}

export function buildGeminiWebPrompt(subject: string, contextText: string): string {
  return `역사 전문가로서 "${subject}"에 대해 알기 쉽고 깊이 있게 설명해줘.\n\n[배경 정보]\n${contextText}\n\n다음 항목으로 정리해줘:\n1. 핵심 배경과 전개 과정\n2. 당시 세계사 및 한국사와의 연관성\n3. 이후 역사에 남긴 결정적 영향과 흥미로운 비하인드`;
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
 * Calls Google Gemini API directly from the browser using the user's own API key.
 */
export async function askGeminiDirect(
  apiKey: string,
  systemInstruction: string,
  history: GeminiChatMessage[]
): Promise<string> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey.trim()
  )}`;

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
    headers: { 'Content-Type': 'application/json' },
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
