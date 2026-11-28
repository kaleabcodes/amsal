# Amsal AI assistant example

A Next.js app where an Amsal avatar is the face of a Gemini-powered assistant. It listens while
you type, thinks while the request is out, picks its own mood, and reads its reply aloud with its
lips following the voice.

```sh
cp .env.example .env.local   # add your GOOGLE_GENERATIVE_AI_API_KEY (from Google AI Studio)
npm run amsal   # pack the SDK from this checkout
npm install
npm run dev
```

Use **Stop response** to interrupt a reply during streaming or playback.

## How it works

- `app/api/chat/route.ts` streams Gemini’s reply with the AI SDK. `MOOD_INSTRUCTIONS` from
  `amsal-avatars/assistant` asks the model to start replies with a tag like `[mood:happy]`.
- `app/page.tsx` passes `useChat()`'s `status` and the latest reply to `useAvatarAssistant`,
  then spreads `avatarProps` onto `<PersonAvatar />`.
- `useVoice()` reads replies with the browser's voice. For a natural voice, add a text-to-speech
  route and pass `speak: (text, signal) => fetch('/api/tts', …).then((r) => r.blob())`: any
  service that returns audio works, and the mouth follows the real sound.

Using another provider? Swap `@ai-sdk/google` for any AI SDK provider and update the server-side model and API key.
