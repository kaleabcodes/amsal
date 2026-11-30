import { MOOD_INSTRUCTIONS } from '../src/assistant.ts';
import { getPerson } from '../src/core/person/examples.ts';
import { readMessages } from './chat.ts';
import { quotaWait, tooMany } from './limit.ts';

const API = 'https://api.addisassistant.com/api/v1';
const MAX_CHARS = 600;

export const ADDIS_VOICES: Record<string, string> = {
  Kore: 'am-hamen',
  Sulafat: 'am-meron',
  Puck: 'am-dawit',
  Charon: 'am-yohanes-calm',
};

async function call(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (error) {
    if ((init.signal as AbortSignal | undefined)?.aborted) throw error;
    return fetch(url, init);
  }
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

async function failure(res: Response, what: string): Promise<Response> {
  if (res.status === 429) return tooMany(what, await quotaWait(res));
  const data = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
  const code = data?.error?.code ?? '';
  if (res.status === 402 || /credit|balance|insufficient/i.test(code + (data?.error?.message ?? ''))) {
    return json(503, { error: `${what} has run out of credit for now. Try again later.` });
  }
  return json(502, { error: `${what} answered ${res.status}${data?.error?.message ? `: ${data.error.message}` : ''}.` });
}

export async function handleAddisChat(request: Request, apiKey: string): Promise<Response> {
  if (request.method === 'GET') return json(200, { ready: true, provider: 'addis', language: 'am' });
  if (request.method !== 'POST') return json(405, { error: 'Use POST.' });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(400, { error: 'Send JSON.' });
  }
  const messages = readMessages(body);
  if (!messages) return json(400, { error: 'Send { messages: [{ role, text }] } ending with a user message.' });
  const asked = (body as { person?: unknown })?.person;
  const name = (typeof asked === 'string' && getPerson(asked)?.name) || 'Hirut';
  const last = messages[messages.length - 1];
  let res: Response;
  try {
    res = await call(`${API}/chat_generate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': apiKey },
      body: JSON.stringify({
        prompt: last.text,
        target_language: 'am',
        conversation_history: messages.slice(0, -1).map((m) => ({ role: m.role, content: m.text })),
        persona:
          `You are ${name}, the friendly animated avatar on the Amsal website. Amsal is an open-source (MIT) library of animated ` +
          `avatars for the web, React, Next.js and React Native; avatars show states and moods, follow the cursor and lip-sync to ` +
          `any voice. It installs with "npm install amsal-avatars". Website: amsal.kaleabcodes.dev.`,
        system:
          `Always reply in Amharic. Be warm and concise: one to three short sentences, plain text with no markdown, since replies ` +
          `are read aloud.\n\n${MOOD_INSTRUCTIONS}`,
        generation_config: { temperature: 0.8, maxOutputTokens: 512 },
      }),
      signal: request.signal,
    });
  } catch {
    return json(502, { error: 'Could not reach Addis AI.' });
  }
  if (!res.ok) return failure(res, 'The chat');
  const data = (await res.json().catch(() => null)) as { data?: { response_text?: string } } | null;
  const text = data?.data?.response_text?.trim();
  if (!text) return json(502, { error: 'Addis AI sent an empty reply.' });
  return new Response(text, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
}

const fromDataUrl = (url: string): Uint8Array<ArrayBuffer> | null => {
  const comma = url.indexOf(',');
  if (!url.startsWith('data:') || comma < 0) return null;
  return Uint8Array.from(atob(url.slice(comma + 1)), (c) => c.charCodeAt(0));
};

export async function handleAddisSpeak(request: Request, apiKey: string): Promise<Response> {
  if (request.method !== 'POST') return json(405, { error: 'Use POST.' });
  let body: { text?: unknown; voice?: unknown };
  try {
    body = await request.json();
  } catch {
    return json(400, { error: 'Send JSON.' });
  }
  const text = typeof body.text === 'string' ? body.text.trim().slice(0, MAX_CHARS) : '';
  if (!text) return json(400, { error: 'Send { text }.' });
  const voiceId = ADDIS_VOICES[String(body.voice)] ?? ADDIS_VOICES.Kore;
  const streaming = new URL(request.url).searchParams.get('stream') === '1';
  let res: Response;
  try {
    res = await call(`${API}/voice/generations${streaming ? '/stream' : ''}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': apiKey },
      body: JSON.stringify({ voice_id: voiceId, language: 'am', text, output_format: 'mp3_44100', client_request_id: crypto.randomUUID() }),
      signal: request.signal,
    });
  } catch {
    return json(502, { error: 'Could not reach Addis AI.' });
  }
  if (!res.ok) return failure(res, 'The voice');
  if (streaming && res.body && res.headers.get('x-addis-audio-protocol')) {
    return new Response(res.body, { headers: { 'content-type': 'application/x-addis-frames', 'cache-control': 'no-store', 'x-accel-buffering': 'no' } });
  }
  const data = (await res.json().catch(() => null)) as { data?: { audio?: string; audio_url?: string; mime_type?: string } } | null;
  const inline = data?.data?.audio ? fromDataUrl(data.data.audio) : null;
  let bytes: Uint8Array<ArrayBuffer> | null = inline;
  if (!bytes && data?.data?.audio_url) {
    const clip = await fetch(data.data.audio_url, { headers: { 'x-api-key': apiKey }, signal: request.signal }).catch(() => null);
    if (clip?.ok) bytes = new Uint8Array(await clip.arrayBuffer());
  }
  if (!bytes?.length) return json(502, { error: 'Addis AI sent no audio.' });
  return new Response(bytes, { headers: { 'content-type': data?.data?.mime_type ?? 'audio/mpeg', 'cache-control': 'no-store' } });
}
