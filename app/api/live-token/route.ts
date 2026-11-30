import { handleLiveToken } from '../../../server/live';
import { limited } from '../../../server/limit';

export const dynamic = 'force-dynamic';
export const POST = (request: Request) => limited('live', request) ?? handleLiveToken(request, process.env.GOOGLE_GENERATIVE_AI_API_KEY);
