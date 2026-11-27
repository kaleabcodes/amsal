// Vercel function: POST /api/chat. Set GOOGLE_GENERATIVE_AI_API_KEY in the project's settings.
import { handleChat } from '../server/chat.ts';

export function POST(request: Request): Promise<Response> {
  return handleChat(request, process.env.GOOGLE_GENERATIVE_AI_API_KEY);
}

export function GET(request: Request): Promise<Response> {
  return handleChat(request, process.env.GOOGLE_GENERATIVE_AI_API_KEY);
}
