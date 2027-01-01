/**
 * Commercial-Ready Cloudflare Worker Proxy for Built-in AI History Teacher
 * ------------------------------------------------------------------------
 * Deploy with: `wrangler deploy worker/gemini-proxy.ts`
 * Set secret:  `wrangler secret put GEMINI_API_KEY`
 *
 * Economics (Gemini 2.5 Flash):
 *  - ~0.5~1 KRW per student question (~200 KRW/month for 200 questions/student)
 *  - Enables 90%+ gross margin on ₩14,900~₩19,900 annual/lifetime EdTech plans
 *    while keeping GEMINI_API_KEY 100% hidden on the server!
 */

interface Env {
  GEMINI_API_KEY: string;
  ALLOWED_ORIGIN?: string;
}

const DAILY_LIMIT_PER_IP = 40;
const rateBuckets = new Map<string, { day: string; count: number }>();

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const corsHeaders = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }
    if (request.method !== 'POST') {
      return new Response('Method Not Allowed', { status: 405, headers: corsHeaders });
    }

    // Simple daily rate-limit per client IP (protect API budget)
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const today = new Date().toISOString().slice(0, 10);
    const bucket = rateBuckets.get(ip);
    if (bucket && bucket.day === today) {
      if (bucket.count >= DAILY_LIMIT_PER_IP) {
        return new Response(
          JSON.stringify({ error: '오늘의 AI 역사 선생님 질문 횟수(40회)를 모두 사용했어요. 내일 다시 만나요!' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      bucket.count += 1;
    } else {
      rateBuckets.set(ip, { day: today, count: 1 });
    }

    try {
      const body = (await request.json()) as {
        systemInstruction?: string;
        history?: { role: 'user' | 'model'; text: string }[];
      };

      const res = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': env.GEMINI_API_KEY,
          },
          body: JSON.stringify({
            system_instruction: {
              parts: [{ text: body.systemInstruction || '친절한 한국사·세계사 선생님으로 답하세요.' }],
            },
            contents: (body.history || []).slice(-8).map((m) => ({
              role: m.role,
              parts: [{ text: m.text }],
            })),
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 1024,
            },
          }),
        }
      );

      if (!res.ok) {
        return new Response(JSON.stringify({ error: `Upstream Gemini error ${res.status}` }), {
          status: 502,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const text =
        data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';

      return new Response(JSON.stringify({ text }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    } catch (err) {
      return new Response(
        JSON.stringify({ error: err instanceof Error ? err.message : 'Proxy error' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }
  },
};
