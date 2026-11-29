import { handleChat } from '../../../server/chat';
import { limited } from '../../../server/limit';

const key = () => process.env.GOOGLE_GENERATIVE_AI_API_KEY;
export const dynamic = 'force-dynamic';
export const POST = (request: Request) => limited('chat', request) ?? handleChat(request, key());
export const GET = (request: Request) => handleChat(request, key());
