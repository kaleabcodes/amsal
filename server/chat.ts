import { quotaWait, tooMany } from './limit.ts';
import { MOOD_INSTRUCTIONS } from '../src/assistant.ts';
import { getPerson } from '../src/core/person/examples.ts';

const MODELS = ['gemini-3.5-flash-lite', 'gemini-2.5-flash'];
const MAX_MESSAGES = 12;
const MAX_CHARS = 1000;

export const instructions = (name: string) =>
  `You are ${name}, the friendly avatar on the Amsal website. Amsal is an open-source (MIT) library of ` +
  `animated SVG avatars for the web, React, Next.js and React Native; avatars can show states ` +
  `(idle, listening, thinking, speaking, done, blocked) and moods, and can be connected to any AI ` +
  `model with the useAvatarAssistant hook. It installs with "npm install amsal-avatars" and imports from paths like amsal-avatars/react. Website: amsal.kaleabcodes.dev. Be warm and concise: one to three short sentences, ` +
  `plain text with no markdown, since replies are read aloud.\n\n${MOOD_INSTRUCTIONS}`;

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

const json = (status: number, error: string) =>
  new Response(JSON.stringify({ error }), { status, headers: { 'content-type': 'application/json' } });

export function readMessages(body: unknown): ChatMessage[] | null {
  const list = (body as { messages?: unknown })?.messages;
  if (!Array.isArray(list)) return null;
  const messages = list
    .filter((m): m is ChatMessage => (m?.role === 'user' || m?.role === 'assistant') && typeof m?.text === 'string')
    .map((m) => ({ role: m.role, text: m.text.slice(0, MAX_CHARS) }))
    .filter((m) => m.text.trim())
    .slice(-MAX_MESSAGES);
  while (messages[0]?.role === 'assistant') messages.shift();
  return messages.length && messages[messages.length - 1].role === 'user' ? messages : null;
}

async function askGemini(messages: ChatMessage[], apiKey: string, name: string, signal?: AbortSignal): Promise<Response> {
  const contents = messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.text }] }));
  let last: Response | undefined;
  for (const model of MODELS) {
    const thinkingConfig = model.startsWith('gemini-2') ? { thinkingBudget: 0 } : { thinkingLevel: 'minimal' };
    const body = JSON.stringify({
      systemInstruction: { parts: [{ text: instructions(name) }] },
      contents,
      generationConfig: { maxOutputTokens: 1024, temperature: 0.8, thinkingConfig },
    });
    last = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
      body,
      signal,
    });
    if (last.ok || (last.status !== 503 && last.status !== 429 && last.status !== 404)) return last;
  }
  return last!;
}

function textStream(upstream: ReadableStream<Uint8Array>): ReadableStream<Uint8Array> {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = '';
  return upstream.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        buffer += decoder.decode(chunk, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          try {
            const event = JSON.parse(line.slice(5));
            const parts: { text?: string; thought?: boolean }[] = event?.candidates?.[0]?.content?.parts ?? [];
            const text = parts.filter((p) => !p.thought).map((p) => p.text ?? '').join('');
            if (text) controller.enqueue(encoder.encode(text));
          } catch {
          }
        }
      },
    }),
  );
}

export async function handleChat(request: Request, apiKey: string | undefined): Promise<Response> {
  if (request.method === 'GET') {
    return new Response(JSON.stringify({ ready: !!apiKey, provider: 'gemini' }), {
      headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
    });
  }
  if (request.method !== 'POST') return json(405, 'Use POST.');
  if (!apiKey) return json(503, 'The chat is not set up: GOOGLE_GENERATIVE_AI_API_KEY is missing.');
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(400, 'Send JSON.');
  }
  const messages = readMessages(body);
  if (!messages) return json(400, 'Send { messages: [{ role, text }] } ending with a user message.');

  let upstream: Response;
  try {
    const asked = (body as { person?: unknown })?.person;
    const name = (typeof asked === 'string' && getPerson(asked)?.name) || 'Hirut';
    upstream = await askGemini(messages, apiKey, name, request.signal);
  } catch {
    return json(502, 'Could not reach the model.');
  }
  if (upstream.status === 429) return tooMany('The chat', await quotaWait(upstream));
  if (!upstream.ok || !upstream.body) {
    const busy = upstream.status === 503;
    return json(busy ? 503 : 502, busy ? 'The model is busy, try again in a moment.' : `The model answered ${upstream.status}.`);
  }
  return new Response(textStream(upstream.body), {
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
  });
}
