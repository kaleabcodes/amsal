import { useEffect, useRef, useState } from 'react';
import type { AvatarMood } from '../core/types';
import type { ChatStatus } from '../assistant';
import { asPortrait } from '../core';
import { getPerson } from '../examples';
import { PersonAvatar } from '../PersonAvatar';
import { canSay } from '../voice';
import { useAvatarAssistant, useVoice } from '../useAvatarAssistant';
import { CodeBlock, Glyph } from './parts';
import { href } from './router';

const selam = asPortrait(getPerson('selam')!);
/** Selam looks straight out at the person talking to her, not at the cursor. */
const LOOK_AHEAD = { x: 0, y: 0 };

/**
 * The site is static, so this Selam answers from a script rather than a model, but it runs on
 * the same `useAvatarAssistant` a real app uses: the reply streams in with a mood tag, then the
 * browser's voice reads it and the lips follow.
 */
const SCRIPT: { match: RegExp; reply: string }[] = [
  { match: /\b(down|outage|crash|crashed|broke|broken|fire|panic)\b/i, reply: '[mood:scared] Oh no, that’s alarming! [mood:calm] Okay, deep breath. Roll back the last deploy first, then we’ll read the logs together.' },
  { match: /\b(shipped|launched|released|finished|did it|passed|won)\b/i, reply: '[mood:proud] You shipped it! That’s a real achievement. [mood:excited] Go celebrate, you earned it!' },
  { match: /\b(sad|bad|tired|awful|rough|stress|lonely|lost)\b/i, reply: '[mood:loving] I’m sorry it’s a rough one. You don’t have to fix everything today. [mood:calm] What’s one small thing I can help with?' },
  { match: /\b(angry|mad|hate|furious|annoyed)\b/i, reply: '[mood:calm] That sounds really frustrating, and it’s okay to feel that way. Tell me what happened.' },
  { match: /\b(joke|funny|laugh)\b/i, reply: '[mood:curious] Why did the avatar go to school? [mood:happy] To improve its expressions! Ha!' },
  { match: /\b(guess what|wow|really|no way|did you know)\b/i, reply: '[mood:surprised] Wait, really? I did not see that coming! Tell me more.' },
  { match: /\b(confus|don’t understand|don't understand|makes no sense|huh)/i, reply: '[mood:confused] Hmm, I’m a little lost too. [mood:curious] Can you tell me which part feels unclear?' },
  { match: /\b(cute|pretty|beautiful|smart|best|love you|amazing)\b/i, reply: '[mood:shy] Oh, stop it, you’re making me blush. Thank you!' },
  { match: /\b(thank|thanks|appreciate)\b/i, reply: '[mood:loving] You’re so welcome. I’m always happy to help.' },
  { match: /\b(how|work|works|ai|model|llm|mood)\b/i, reply: '[mood:curious] Your chat tells me where the conversation is, and the model starts each reply with a mood tag. [mood:excited] I show that feeling while I talk!' },
  { match: /\b(install|npm|setup|use|react|next)\b/i, reply: '[mood:excited] Run npm install amsal-avatars, then add the useAvatarAssistant hook to your chat. Any AI provider works.' },
  { match: /\b(hi|hello|hey|selam|salam)\b/i, reply: '[mood:excited] Selam! I’m an Amsal avatar. Tell me some news, ask for a joke, or tell me how your day is going.' },
];
const FALLBACK = '[mood:curious] Interesting! In a real app a model would answer here. Try one of the suggestions below.';
const SUGGESTIONS = ['Hello!', 'Tell me a joke', 'I shipped my app!', 'I’m having a rough day', 'Production is down!', 'Guess what?'];

type Line = { id: number; role: 'user' | 'assistant'; text: string };
/** `live`: answers come from Gemini through /api/chat. `script`: no model is connected here. */
type Source = 'checking' | 'live' | 'script';

/** The chat endpoint, relative so it works under any base path. */
const CHAT_URL = 'api/chat';
const SPEAK_URL = 'api/speak';

/** Selam's voice from the server (Gemini speech), in a tone that fits the mood. */
async function speakOnServer(text: string, signal: AbortSignal, mood?: AvatarMood): Promise<Blob> {
  const res = await fetch(SPEAK_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text, mood }),
    signal,
  });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? `Speech answered ${res.status}.`);
  return res.blob();
}

export function AssistantDemo() {
  const voice = useVoice();
  const [voiceOn, setVoiceOn] = useState(true);
  const [status, setStatus] = useState<ChatStatus>('ready');
  const [source, setSource] = useState<Source>('checking');
  const [notice, setNotice] = useState('');
  // The server's voice failed once (busy, offline): use the browser's own voice from then on.
  const [serverVoiceFailed, setServerVoiceFailed] = useState(false);
  const serverVoice = source === 'live' && !serverVoiceFailed;
  const canSpeak = serverVoice || canSay();
  const [input, setInput] = useState('');
  const [log, setLog] = useState<Line[]>([{ id: 0, role: 'assistant', text: '[mood:excited] Hi, I’m Selam. Tell me something and watch my face!' }]);
  const timers = useRef<number[]>([]);
  const request = useRef<AbortController | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const last = log[log.length - 1];

  const assistant = useAvatarAssistant({
    status,
    reply: last.role === 'assistant' ? last.text : '',
    listening: input.trim().length > 0,
    voice,
    speak: !voiceOn || !canSpeak ? false : serverVoice ? speakOnServer : 'browser',
    defaultMood: 'neutral',
    onSpeakError: () => {
      setServerVoiceFailed(true);
      setNotice('The voice service didn’t answer, so replies now use your browser’s voice.');
    },
  });

  // Is a model connected? A static host has no /api/chat, so the demo keeps to its script.
  useEffect(() => {
    const controller = new AbortController();
    fetch(CHAT_URL, { signal: controller.signal })
      .then((r) => (r.ok && r.headers.get('content-type')?.includes('json') ? r.json() : null))
      .then((data: { ready?: boolean } | null) => setSource(data?.ready ? 'live' : 'script'))
      .catch(() => !controller.signal.aborted && setSource('script'));
    return () => controller.abort();
  }, []);

  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
      request.current?.abort();
    },
    [],
  );
  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [log]);

  const setReply = (id: number, text: string) => setLog((l) => l.map((line) => (line.id === id ? { ...line, text } : line)));

  /** Stream a scripted reply a few characters at a time, as a model would. */
  const playScript = (question: string, id: number, delay: number) => {
    const reply = SCRIPT.find((s) => s.match.test(question))?.reply ?? FALLBACK;
    const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
    at(delay, () => {
      setStatus('streaming');
      setLog((l) => [...l, { id, role: 'assistant', text: '' }]);
    });
    for (let i = 4; i < reply.length + 4; i += 4) at(delay + i * 9, () => setReply(id, reply.slice(0, i)));
    at(delay + (reply.length + 8) * 9, () => {
      setReply(id, reply);
      setStatus('ready');
    });
  };

  /** Ask the real model and stream its words in. Resolves false if nothing came back. */
  const askModel = async (history: Line[], id: number, progress: { started: boolean }) => {
    const controller = new AbortController();
    request.current = controller;
    const res = await fetch(CHAT_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ messages: history.map(({ role, text }) => ({ role, text })) }),
      signal: controller.signal,
    });
    if (!res.ok || !res.body) {
      const error = await res.json().catch(() => null);
      throw new Error(error?.error ?? `The chat answered ${res.status}.`);
    }
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let text = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      if (!text) {
        progress.started = true;
        setStatus('streaming');
        setLog((l) => [...l, { id, role: 'assistant', text: value }]);
      } else setReply(id, text + value);
      text += value;
    }
    if (!text.trim()) throw new Error('The model sent an empty reply.');
    setStatus('ready');
  };

  const send = (text: string) => {
    const question = text.trim();
    if (!question || status === 'submitted' || status === 'streaming') return;
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    const id = Date.now();
    const history = [...log, { id, role: 'user' as const, text: question }];
    setInput('');
    setNotice('');
    setLog(history);
    setStatus('submitted');
    if (source !== 'live') return playScript(question, id + 1, 900);
    const progress = { started: false };
    askModel(history, id + 1, progress).catch((error: unknown) => {
      if (request.current?.signal.aborted) return;
      // Cut off partway: keep what arrived.
      if (progress.started) return setStatus('ready');
      // Nothing arrived (busy model, network): answer from the script so the demo still works.
      setNotice(`${error instanceof Error ? error.message : 'The model did not answer.'} Showing a scripted reply.`);
      playScript(question, id + 1, 0);
    });
  };

  const clean = (line: Line) => (line === last ? assistant.text : line.text.replace(/\[\s*mood\s*:[^\]]*\]\s*/gi, ''));

  return (
    <section className="section" id="assistant" aria-labelledby="assistant-title">
      <div className="section-head" data-reveal>
        <p className="kicker" data-stagger>AI assistants</p>
        <h2 id="assistant-title" data-stagger>
          Give your AI a <span className="hl-text">face</span>.
        </h2>
        <p className="section-sub" data-stagger>
          Connect any model and the avatar listens while you type, thinks while it waits, picks its own mood,
          and talks with lips that follow the voice. Selam here runs on Gemini; yours can use any model.
        </p>
      </div>

      <div className="talk" data-reveal>
        <div className="talk-stage" data-stagger>
          <div className="talk-disc">
            <PersonAvatar definition={selam} {...assistant.avatarProps} lookAt={LOOK_AHEAD} label={`Selam, ${assistant.state}`} />
          </div>
          <div className="talk-meta" aria-live="polite">
            <span className={`talk-dot is-${assistant.state}`} />
            {assistant.state === 'speaking' ? 'Speaking' : assistant.state === 'thinking' ? 'Thinking…' : assistant.state === 'listening' ? 'Listening' : assistant.state === 'blocked' ? 'Something went wrong' : 'Ready'}
            <span className="talk-mood">{assistant.mood}</span>
          </div>
          <p className={`talk-source is-${source}`}>
            {source === 'live' ? 'Live · Gemini' : source === 'script' ? 'Scripted demo · no model connected' : 'Connecting…'}
          </p>
        </div>

        <div className="talk-chat" data-stagger>
          <div className="talk-log" ref={logRef} aria-live="polite">
            {log.map((line) => (
              <p key={line.id} className={`talk-msg is-${line.role}`}>
                {clean(line) || <span className="talk-typing" aria-label="Typing"><i /><i /><i /></span>}
              </p>
            ))}
          </div>
          {notice && <p className="talk-notice" role="status">{notice}</p>}
          <div className="talk-suggest">
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" className="chip" onClick={() => send(s)} disabled={status !== 'ready'}>
                {s}
              </button>
            ))}
          </div>
          <form
            className="talk-form"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Say something to Selam…" aria-label="Message to Selam" maxLength={200} />
            <button type="submit" className="btn btn-lime" disabled={!input.trim() || status !== 'ready'} aria-label="Send">
              <Glyph name="arrow" size={17} />
            </button>
          </form>
          <div className="talk-foot">
            <label className="talk-voice">
              <input
                type="checkbox"
                checked={voiceOn && canSpeak}
                disabled={!canSpeak}
                onChange={(e) => {
                  setVoiceOn(e.target.checked);
                  assistant.stop();
                }}
              />
              {!canSpeak ? 'This browser can’t speak' : serverVoice ? 'Read replies aloud (Gemini voice)' : 'Read replies aloud'}
            </label>
            <a className="text-link" href={href('docs', 'assistant')}>
              Build your own <Glyph name="arrow" size={15} />
            </a>
          </div>
        </div>
      </div>

      <div className="talk-code" data-reveal>
        <CodeBlock
          file="app/page.tsx"
          code={`const { messages, sendMessage, status } = useChat();   // any AI provider
const voice = useVoice();
const assistant = useAvatarAssistant({ status, reply: lastReply(messages), voice });

<PersonAvatar definition={asPortrait(getPerson('selam')!)} {...assistant.avatarProps} />`}
        />
      </div>
    </section>
  );
}
