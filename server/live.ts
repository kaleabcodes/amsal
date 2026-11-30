import { getPerson } from '../src/core/person/examples.ts';
import { voiceFor } from '../src/site/voices.ts';

export const LIVE_MODEL = 'gemini-3.8-live';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export async function handleLiveToken(request: Request, apiKey: string | undefined): Promise<Response> {
  if (request.method !== 'POST') return json(405, { error: 'Use POST.' });
  if (!apiKey) return json(503, { error: 'Live voice is not set up: GOOGLE_GENERATIVE_AI_API_KEY is missing.' });
  let body: { person?: unknown } = {};
  try {
    body = await request.json();
  } catch {}
  const person = (typeof body.person === 'string' && getPerson(body.person)) || getPerson('hirut')!;
  const now = Date.now();
  const spoken =
    `You are ${person.name}, the friendly animated avatar on the Amsal website, talking out loud with a visitor in real time. ` +
    `Amsal is an open-source (MIT) library of animated avatars for the web, React, Next.js and React Native; avatars show ` +
    `states and moods, follow the cursor, and lip-sync to any voice. It installs with "npm install amsal-avatars". ` +
    `Speak Amharic by default, and switch language only if the visitor clearly speaks another one. ` +
    `Speak naturally and warmly, in one to three short sentences per turn, like a real conversation. Let your feelings show ` +
    `in your voice. If someone interrupts, stop and listen.`;
  let res: Response;
  try {
    res = await fetch('https://generativelanguage.googleapis.com/v1beta/auth_tokens', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        uses: 1,
        expireTime: new Date(now + 10 * 60 * 1000).toISOString(),
        newSessionExpireTime: new Date(now + 60 * 1000).toISOString(),
        bidiGenerateContentSetup: {
          model: `models/${LIVE_MODEL}`,
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voiceFor(person.id) } } },
          },
          systemInstruction: { parts: [{ text: spoken }] },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
      }),
      signal: request.signal,
    });
  } catch {
    return json(502, { error: 'Could not reach the live voice service.' });
  }
  const data = (await res.json().catch(() => null)) as { name?: string; error?: { message?: string } } | null;
  if (!res.ok || !data?.name) return json(res.status === 429 ? 503 : 502, { error: data?.error?.message ?? `The token service answered ${res.status}.` });
  return json(200, { token: data.name, model: LIVE_MODEL, person: person.id });
}
