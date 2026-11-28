/**
 * The site's describe endpoint: POST { description, name? } and get back a person definition that
 * matches it, e.g. "a grandmother with gray locs and round glasses". Gemini picks from the allowed
 * values and the result is checked with validatePerson before it's returned, so the studio only
 * ever receives a valid person. The API key stays here (GOOGLE_GENERATIVE_AI_API_KEY).
 */
import {
  ACCESSORY_KINDS,
  AGES,
  BROW_STYLES,
  EYE_SHAPES,
  FACIAL_HAIR,
  HAIR_STYLES,
  LIP_SHAPES,
  MOUTH_STYLES,
  NOSE_STYLES,
  OUTFIT_STYLES,
} from '../src/core/person/types.ts';
import { validatePerson } from '../src/core/person/validate.ts';

const MODELS = ['gemini-3.5-flash-lite', 'gemini-2.5-flash'];
const MAX_CHARS = 300;

const json = (status: number, body: object) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

const list = (values: readonly string[]) => values.map((v) => `"${v}"`).join(', ');

const INSTRUCTIONS = `You design avatars. Given a description of a person, reply with only a JSON object (no prose) in this shape:
{
  "version": 1, "kind": "person", "id": "<lowercase-slug>", "name": "<display name>",
  "skin": "#rrggbb", "age": one of [${list(AGES)}],
  "hair": { "style": one of [${list(HAIR_STYLES)}], "color": "#rrggbb", "tips"?: "#rrggbb" },
  "face": {
    "eyeShape"?: one of [${list(EYE_SHAPES)}], "brows"?: one of [${list(BROW_STYLES)}],
    "nose"?: one of [${list(NOSE_STYLES)}], "lips"?: one of [${list(LIP_SHAPES)}],
    "mouth"?: one of [${list(MOUTH_STYLES)}], "facialHair"?: one of [${list(FACIAL_HAIR)}],
    "irisColor"?: "#rrggbb", "freckles"?: boolean, "moles"?: boolean, "dimples"?: boolean, "vitiligo"?: boolean,
    "makeup"?: { "eyeliner"?: boolean, "eyeshadow"?: "#rrggbb", "lipstick"?: "#rrggbb", "blush"?: "#rrggbb" }
  },
  "outfit": { "style": one of [${list(OUTFIT_STYLES)}], "color": "#rrggbb", "accent"?: "#rrggbb" },
  "accessories"?: [ { "kind": one of [${list(ACCESSORY_KINDS)}], "color"?: "#rrggbb" } ]
}
Use only those values. Choose a realistic skin color for the person described. At most one hat, one pair of glasses, one audio accessory and one face covering. Leave out fields the description doesn't suggest.`;

async function askGemini(description: string, apiKey: string, signal?: AbortSignal): Promise<unknown> {
  const body = (model: string) =>
    JSON.stringify({
      systemInstruction: { parts: [{ text: INSTRUCTIONS }] },
      contents: [{ role: 'user', parts: [{ text: description }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.7,
        maxOutputTokens: 1024,
        thinkingConfig: model.startsWith('gemini-2') ? { thinkingBudget: 0 } : { thinkingLevel: 'minimal' },
      },
    });
  let status = 502;
  for (const model of MODELS) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
      body: body(model),
      signal,
    });
    if (!res.ok) {
      status = res.status;
      if (res.status === 503 || res.status === 429 || res.status === 404) continue;
      break;
    }
    const data = await res.json();
    const text: string = (data?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? '').join('');
    return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ''));
  }
  throw Object.assign(new Error('model unavailable'), { status });
}

export async function handleDescribe(request: Request, apiKey: string | undefined): Promise<Response> {
  if (request.method !== 'POST') return json(405, { error: 'Use POST.' });
  if (!apiKey) return json(503, { error: 'Describing is not set up: GOOGLE_GENERATIVE_AI_API_KEY is missing.' });
  let body: { description?: unknown; name?: unknown };
  try {
    body = await request.json();
  } catch {
    return json(400, { error: 'Send JSON.' });
  }
  const description = typeof body.description === 'string' ? body.description.trim().slice(0, MAX_CHARS) : '';
  if (!description) return json(400, { error: 'Send { description }.' });

  // Two tries: a model now and then returns something that doesn't validate.
  for (let attempt = 0; attempt < 2; attempt++) {
    let raw: unknown;
    try {
      raw = await askGemini(description, apiKey, request.signal);
    } catch (error) {
      const status = (error as { status?: number }).status;
      if (status === 503 || status === 429) return json(503, { error: 'The model is busy, try again in a moment.' });
      if (error instanceof SyntaxError) continue;
      return json(502, { error: 'Could not reach the model.' });
    }
    if (raw && typeof raw === 'object' && typeof body.name === 'string' && body.name.trim()) (raw as { name: string }).name = body.name.trim().slice(0, 48);
    const result = validatePerson(raw);
    if (result.ok) return json(200, { person: result.value });
  }
  return json(422, { error: 'Couldn’t make a person from that description. Try describing it differently.' });
}
