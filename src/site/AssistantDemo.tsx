import { useEffect, useRef, useState } from 'react';
import type { ChatStatus } from '../assistant';
import { getPerson } from '../examples';
import { PersonAvatar } from '../PersonAvatar';
import { canSay } from '../voice';
import { useAvatarAssistant, useVoice } from '../useAvatarAssistant';
import { CodeBlock, Glyph } from './parts';
import { href } from './router';

const selam = getPerson('selam')!;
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
  { match: /\b(install|npm|setup|use|react|next)\b/i, reply: '[mood:excited] Run npm install amsal, then add the useAvatarAssistant hook to your chat. Any AI provider works.' },
  { match: /\b(hi|hello|hey|selam|salam)\b/i, reply: '[mood:excited] Selam! I’m an Amsal avatar. Tell me some news, ask for a joke, or tell me how your day is going.' },
];
const FALLBACK = '[mood:curious] Interesting! In a real app a model would answer here. Try one of the suggestions below.';
const SUGGESTIONS = ['Hello!', 'Tell me a joke', 'I shipped my app!', 'I’m having a rough day', 'Production is down!', 'Guess what?'];

type Line = { id: number; role: 'user' | 'assistant'; text: string };

export function AssistantDemo() {
  const voice = useVoice();
  const [voiceOn, setVoiceOn] = useState(true);
  const [status, setStatus] = useState<ChatStatus>('ready');
  const [input, setInput] = useState('');
  const [log, setLog] = useState<Line[]>([{ id: 0, role: 'assistant', text: '[mood:excited] Hi, I’m Selam. Tell me something and watch my face!' }]);
  const timers = useRef<number[]>([]);
  const logRef = useRef<HTMLDivElement>(null);
  const last = log[log.length - 1];

  const assistant = useAvatarAssistant({
    status,
    reply: last.role === 'assistant' ? last.text : '',
    listening: input.trim().length > 0,
    voice,
    speak: voiceOn && canSay() ? 'browser' : false,
    defaultMood: 'neutral',
  });

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [log]);

  const send = (text: string) => {
    const question = text.trim();
    if (!question || status === 'submitted' || status === 'streaming') return;
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    const reply = SCRIPT.find((s) => s.match.test(question))?.reply ?? FALLBACK;
    const id = Date.now();
    setInput('');
    setLog((l) => [...l, { id, role: 'user', text: question }]);
    setStatus('submitted');
    // Think for a moment, then stream the reply a few characters at a time, as a model would.
    const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
    at(900, () => {
      setStatus('streaming');
      setLog((l) => [...l, { id: id + 1, role: 'assistant', text: '' }]);
    });
    for (let i = 4; i < reply.length + 4; i += 4) {
      at(900 + i * 9, () => setLog((l) => l.map((line) => (line.id === id + 1 ? { ...line, text: reply.slice(0, i) } : line))));
    }
    at(900 + (reply.length + 8) * 9, () => {
      setLog((l) => l.map((line) => (line.id === id + 1 ? { ...line, text: reply } : line)));
      setStatus('ready');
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
          and talks with lips that follow the voice. This demo answers from a script; yours would use a real model.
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
        </div>

        <div className="talk-chat" data-stagger>
          <div className="talk-log" ref={logRef} aria-live="polite">
            {log.map((line) => (
              <p key={line.id} className={`talk-msg is-${line.role}`}>
                {clean(line) || <span className="talk-typing" aria-label="Typing"><i /><i /><i /></span>}
              </p>
            ))}
          </div>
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
                checked={voiceOn && canSay()}
                disabled={!canSay()}
                onChange={(e) => {
                  setVoiceOn(e.target.checked);
                  assistant.stop();
                }}
              />
              {canSay() ? 'Read replies aloud' : 'This browser can’t speak'}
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

<PersonAvatar definition={getPerson('selam')!} {...assistant.avatarProps} />`}
        />
      </div>
    </section>
  );
}
