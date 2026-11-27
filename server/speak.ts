/**
 * The site's text-to-speech endpoint: POST { text, mood? } and get back a WAV file of Selam saying
 * it, in a tone that fits the mood. Uses Gemini's speech models with the same server-side key as
 * /api/chat, so the voice works in every browser (many Linux browsers have no built-in voices).
 */
import { AVATAR_MOODS, type AvatarMood } from '../src/core/types.ts';

/** Tried in order: a busy model falls through to the next. */
const MODELS = ['gemini-3.8-flash-tts', 'gemini-2.5-flash-preview-tts'];
const VOICE = 'Kore';
const MAX_CHARS = 600;

/**
 * How each mood should sound, as an audio tag Gemini 3 speech models act on without saying it
 * (`[excitedly] Hello!`). Older models would read the tag aloud, so they get the plain text.
 */
const TONE: Record<AvatarMood, string> = {
  neutral: 'warmly',
  happy: 'cheerfully',
  sad: 'sadly',
  angry: 'firmly',
  worried: 'concerned',
  curious: 'curiously',
  shy: 'shyly',
  excited: 'excitedly',
  surprised: 'surprised',
  confused: 'puzzled',
  calm: 'calmly',
  proud: 'proudly',
  loving: 'gently',
  scared: 'nervously',
};

const json = (status: number, error: string) =>
  new Response(JSON.stringify({ error }), { status, headers: { 'content-type': 'application/json' } });

/** Wraps raw 16-bit mono PCM in a WAV header so any browser can play it. */
function wav(pcm: Uint8Array<ArrayBuffer>, rate: number): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(44 + pcm.length);
  const view = new DataView(out.buffer);
  const text = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  view.setUint32(4, 36 + pcm.length, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, pcm.length, true);
  out.set(pcm, 44);
  return out;
}

const fromBase64 = (data: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(data), (c) => c.charCodeAt(0));

export async function handleSpeak(request: Request, apiKey: string | undefined): Promise<Response> {
  if (request.method !== 'POST') return json(405, 'Use POST.');
  if (!apiKey) return json(503, 'Speech is not set up: GOOGLE_GENERATIVE_AI_API_KEY is missing.');
  let body: { text?: unknown; mood?: unknown };
  try {
    body = await request.json();
  } catch {
    return json(400, 'Send JSON.');
  }
  const text = typeof body.text === 'string' ? body.text.trim().slice(0, MAX_CHARS) : '';
  if (!text) return json(400, 'Send { text, mood? }.');
  const mood = (AVATAR_MOODS as readonly string[]).includes(body.mood as string) ? (body.mood as AvatarMood) : 'neutral';

  const payload = (model: string) =>
    JSON.stringify({
      contents: [{ parts: [{ text: model.startsWith('gemini-2') ? text : `[${TONE[mood]}] ${text}` }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } },
      },
    });

  let status = 502;
  for (const model of MODELS) {
    let res: Response;
    try {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
        body: payload(model),
        signal: request.signal,
      });
    } catch {
      return json(502, 'Could not reach the speech model.');
    }
    if (!res.ok) {
      status = res.status;
      if (res.status === 503 || res.status === 429 || res.status === 404) continue;
      break;
    }
    const data = await res.json().catch(() => null);
    const audio = data?.candidates?.[0]?.content?.parts?.find((p: { inlineData?: unknown }) => p.inlineData)?.inlineData as
      | { mimeType?: string; data?: string }
      | undefined;
    if (!audio?.data) continue;
    const bytes = fromBase64(audio.data);
    const mime = audio.mimeType?.toLowerCase() ?? '';
    const isWav = mime.includes('wav') || (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46);
    const rate = Number(/rate=(\d+)/.exec(mime)?.[1] ?? 24000);
    return new Response(isWav ? bytes : wav(bytes, rate), {
      headers: { 'content-type': 'audio/wav', 'cache-control': 'no-store' },
    });
  }
  const busy = status === 503 || status === 429;
  return json(busy ? 503 : 502, busy ? 'The voice is busy, try again in a moment.' : `The speech model answered ${status}.`);
}
