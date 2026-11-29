import { handleDescribe } from '../../../server/describe';
import { limited } from '../../../server/limit';

const key = () => process.env.GOOGLE_GENERATIVE_AI_API_KEY;
export const dynamic = 'force-dynamic';
export const POST = (request: Request) => limited('describe', request) ?? handleDescribe(request, key());
export const GET = (request: Request) => handleDescribe(request, key());
