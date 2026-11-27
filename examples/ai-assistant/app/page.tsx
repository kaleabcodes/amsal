'use client';

import { useChat } from '@ai-sdk/react';
import { getPerson } from 'amsal-avatars/examples';
import { PersonAvatar, useAvatarAssistant, useVoice } from 'amsal-avatars/react';
import { useState } from 'react';

const selam = getPerson('selam')!;

/** The text of a UI message: its text parts, in order. */
const textOf = (message: { parts: { type: string; text?: string }[] }) =>
  message.parts.map((part) => (part.type === 'text' ? part.text : '')).join('');

export default function Page() {
  const { messages, sendMessage, status } = useChat();
  const [input, setInput] = useState('');
  const [voiceOn, setVoiceOn] = useState(true);
  const voice = useVoice();

  const last = messages.at(-1);
  const assistant = useAvatarAssistant({
    status,
    reply: last?.role === 'assistant' ? textOf(last) : '',
    listening: input.length > 0,
    voice,
    // 'browser' uses the built-in voice. For a natural voice, return audio from your own TTS route:
    // speak: (text, signal) => fetch('/api/tts', { method: 'POST', body: text, signal }).then((r) => r.blob()),
    speak: voiceOn ? 'browser' : false,
  });

  return (
    <main>
      <div className="avatar">
        <PersonAvatar definition={selam} {...assistant.avatarProps} followPointer />
      </div>
      <p className="status" aria-live="polite">
        Selam is {assistant.state}, feeling {assistant.mood}
      </p>

      <div className="log">
        {messages.map((m) => (
          <div key={m.id} className={`msg ${m.role}`}>
            {/* Show the assistant's words without the mood tags. */}
            {m.role === 'assistant' && m === last ? assistant.text : m.role === 'assistant' ? textOf(m).replace(/\[\s*mood\s*:[^\]]*\]\s*/gi, '') : textOf(m)}
          </div>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!input.trim()) return;
          sendMessage({ text: input });
          setInput('');
        }}
      >
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Say something to Selam…" aria-label="Message" />
        <button type="submit" disabled={status === 'submitted' || status === 'streaming'}>Send</button>
      </form>
      <label>
        <input type="checkbox" checked={voiceOn} onChange={(e) => { setVoiceOn(e.target.checked); assistant.stop(); }} /> Read replies aloud
      </label>
    </main>
  );
}
