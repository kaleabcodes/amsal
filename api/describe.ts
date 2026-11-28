// Vercel function: POST /api/describe. Set GOOGLE_GENERATIVE_AI_API_KEY in the project's settings.
import { handleDescribe } from '../server/describe.ts';

export function POST(request: Request): Promise<Response> {
  return handleDescribe(request, process.env.GOOGLE_GENERATIVE_AI_API_KEY);
}
