import { handleDescribe } from '../../../server/describe';

const key = () => process.env.GOOGLE_GENERATIVE_AI_API_KEY;
export const dynamic = 'force-dynamic';
export const POST = (request: Request) => handleDescribe(request, key());
export const GET = (request: Request) => handleDescribe(request, key());
