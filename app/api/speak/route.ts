import { handleAddisSpeak } from '../../../server/addis';
import { handleSpeak } from '../../../server/speak';
import { limited } from '../../../server/limit';

const speak = (request: Request) => {
  const addis = process.env.ADDIS_API_KEY;
  return addis ? handleAddisSpeak(request, addis) : handleSpeak(request, process.env.GOOGLE_GENERATIVE_AI_API_KEY);
};
export const dynamic = 'force-dynamic';
export const POST = (request: Request) => limited('speak', request) ?? speak(request);
export const GET = (request: Request) => speak(request);
