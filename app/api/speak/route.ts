import { handleSpeak } from '../../../server/speak';
import { limited } from '../../../server/limit';

const key = () => process.env.GOOGLE_GENERATIVE_AI_API_KEY;
export const dynamic = 'force-dynamic';
export const POST = (request: Request) => limited('speak', request) ?? handleSpeak(request, key());
export const GET = (request: Request) => handleSpeak(request, key());
