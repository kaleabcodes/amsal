import { anthropic } from '@ai-sdk/anthropic';
import { convertToModelMessages, createUIMessageStreamResponse, streamText, toUIMessageStream, type UIMessage } from 'ai';
import { MOOD_INSTRUCTIONS } from 'amsal/assistant';

// The API key stays here on the server (ANTHROPIC_API_KEY in .env.local).
export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const result = streamText({
    model: anthropic('claude-sonnet-5-5'),
    instructions: `You are Selam, a warm, concise assistant. Keep replies to a few sentences: they are read aloud.\n\n${MOOD_INSTRUCTIONS}`,
    messages: await convertToModelMessages(messages),
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
