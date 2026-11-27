// Vercel function: POST /api/speak. Set GOOGLE_GENERATIVE_AI_API_KEY in the project's settings.
import { handleSpeak } from '../server/speak.ts';

export function POST(request: Request): Promise<Response> {
  return handleSpeak(request, process.env.GOOGLE_GENERATIVE_AI_API_KEY);
}
