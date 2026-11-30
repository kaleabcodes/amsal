import { handleAddisChat } from '../../../server/addis';
import { handleChat } from '../../../server/chat';
import { limited } from '../../../server/limit';

const answer = (request: Request) => {
  const addis = process.env.ADDIS_API_KEY;
  return addis ? handleAddisChat(request, addis) : handleChat(request, process.env.GOOGLE_GENERATIVE_AI_API_KEY);
};
export const dynamic = 'force-dynamic';
export const POST = (request: Request) => limited('chat', request) ?? answer(request);
export const GET = (request: Request) => answer(request);
