import { handleSpeak } from '../../../server/speak';

const key = () => process.env.GOOGLE_GENERATIVE_AI_API_KEY;
export const dynamic = 'force-dynamic';
export const POST = (request: Request) => handleSpeak(request, key());
export const GET = (request: Request) => handleSpeak(request, key());
