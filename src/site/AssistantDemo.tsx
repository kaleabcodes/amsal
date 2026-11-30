'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { AvatarMood } from '../core/types';
import type { ChatStatus } from '../assistant';
import { asPortrait } from '../core';
import { getPerson } from '../examples';
import { PersonAvatar } from '../PersonAvatar';
import { canSay } from '../voice';
import { useAvatarAssistant, useVoice } from '../useAvatarAssistant';
import { connectGeminiLive, type LiveState, type LiveTalk } from '../live';
import { CodeBlock, Glyph } from './parts';
import { href } from './router';

import { DEFAULT_ASSISTANT, useAssistantPick, voiceFor } from './assistantPick';

const LOOK_AHEAD = { x: 0, y: 0 };

const SCRIPT: { match: RegExp; reply: string }[] = [
  { match: /ወድቋል|ተበላሽ|down|outage|crash|broke/i, reply: '[mood:scared] ወይኔ፣ ይሄ ያስደነግጣል! [mood:calm] እሺ፣ በረጅሙ ይተንፍሱ። መጀመሪያ የመጨረሻውን ለውጥ ይመልሱ፣ ከዚያ ሎጎቹን አብረን እናያለን።' },
  { match: /ለቀቅኩ|ጨረስኩ|አሸነፍኩ|shipped|launched|finished|passed/i, reply: '[mood:proud] አስለቀቁት! ይሄ ትልቅ ስኬት ነው። [mood:excited] እንኳን ደስ ያለዎት፣ ይገባዎታል!' },
  { match: /ከባድ ቀን|አዝኛለሁ|ደክሞኛል|ተጨንቄ|sad|tired|rough|stress/i, reply: '[mood:loving] ከባድ ቀን ስለሆነ አዝናለሁ። ዛሬ ሁሉንም መፍታት የለብዎትም። [mood:calm] በአንድ ትንሽ ነገር ልርዳዎት?' },
  { match: /ተናደድኩ|angry|mad|furious|annoyed/i, reply: '[mood:calm] ይሄ በጣም ያበሳጫል፣ እንደዚህ መሰማቱ ችግር የለውም። ምን እንደተፈጠረ ይንገሩኝ።' },
  { match: /ቀልድ|ያስቁኝ|joke|funny|laugh/i, reply: '[mood:curious] አቫታሩ ለምን ትምህርት ቤት ሄደ? [mood:happy] ፊቱን ለማሳመር! ሃሃ!' },
  { match: /ምን አዲስ|ታውቃለህ|ታውቂያለሽ|guess what|really|no way/i, reply: '[mood:surprised] እውነት? አልጠበቅኩትም ነበር! የበለጠ ይንገሩኝ።' },
  { match: /አመሰግናለሁ|thank|thanks/i, reply: '[mood:loving] ምንም አይደለም። ሁልጊዜ ለመርዳት ደስተኛ ነኝ።' },
  { match: /እንዴት|ይሰራል|how|work|ai|model|mood/i, reply: '[mood:curious] ቻትዎ ውይይቱ የት እንዳለ ይነግረኛል፣ ሞዴሉም እያንዳንዱን መልስ በስሜት ምልክት ይጀምራል። [mood:excited] ስናገር ያንን ስሜት አሳያለሁ!' },
  { match: /ሰላም|ጤና ይስጥልኝ|hi|hello|hey|selam/i, reply: '[mood:excited] ሰላም! እኔ የአምሳል አቫታር ነኝ። ዜና ይንገሩኝ፣ ቀልድ ይጠይቁኝ፣ ወይም ቀንዎ እንዴት እንደሆነ ይንገሩኝ።' },
];
const FALLBACK = '[mood:curious] አስደሳች ነው! በእውነተኛ መተግበሪያ ውስጥ ሞዴል እዚህ ይመልሳል። ከታች ካሉት አንዱን ይሞክሩ።';
const SUGGESTIONS = ['ሰላም!', 'ቀልድ ይንገሩኝ', 'መተግበሪያዬን ለቀቅኩ!', 'ዛሬ ከባድ ቀን ነበር', 'ሰርቨሩ ወድቋል!', 'ምን አዲስ ነገር አለ?'];

const GEEZ: Record<string, string> = {
  hirut: 'ሂሩት', selam: 'ሰላም', almaz: 'አልማዝ', tesfaye: 'ተስፋዬ', dawit: 'ዳዊት', abebe: 'አበበ', tigist: 'ትዕግስት', makeda: 'ማክዳ',
  kidist: 'ቅድስት', senait: 'ሰናይት', biniam: 'ቢንያም', bontu: 'ቦንቱ', tadesse: 'ታደሰ', fikru: 'ፍቅሩ', liya: 'ሊያ', abdi: 'አብዲ',
  haile: 'ኃይሌ', meron: 'ሜሮን', bekele: 'በቀለ', nahom: 'ናሆም', yonas: 'ዮናስ', rahel: 'ራሔል', amanuel: 'አማኑኤል',
};

type Line = { id: number; role: 'user' | 'assistant'; text: string };
type Source = 'checking' | 'live' | 'script';

const CHAT_URL = 'api/chat';
const SPEAK_URL = 'api/speak';
const LIVE_URL = '/api/live-token';

async function* framedAudio(body: ReadableStream<Uint8Array>): AsyncGenerator<Uint8Array> {
  const reader = body.getReader();
  let buffer = new Uint8Array(0);
  const fill = async (size: number) => {
    while (buffer.length < size) {
      const { done, value } = await reader.read();
      if (done) return false;
      const next = new Uint8Array(buffer.length + value.length);
      next.set(buffer);
      next.set(value, buffer.length);
      buffer = next;
    }
    return true;
  };
  try {
    for (;;) {
      if (!(await fill(4))) return;
      const size = new DataView(buffer.buffer, buffer.byteOffset, 4).getUint32(0);
      buffer = buffer.slice(4);
      if (size === 0) return;
      if (!(await fill(size))) return;
      yield buffer.slice(0, size);
      buffer = buffer.slice(size);
    }
  } finally {
    reader.cancel().catch(() => {});
  }
}

async function speakOnServer(text: string, signal: AbortSignal, mood: AvatarMood | undefined, voice: string, stream = false): Promise<Blob | { audio: AsyncIterable<Uint8Array> }> {
  const res = await fetch(stream ? `${SPEAK_URL}?stream=1` : SPEAK_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ text, mood, voice }),
    signal,
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { error?: string; retryAfter?: number } | null;
    throw Object.assign(new Error(data?.error ?? `Speech answered ${res.status}.`), { retryAfter: data?.retryAfter });
  }
  if (res.body && res.headers.get('content-type')?.includes('x-addis-frames')) return { audio: framedAudio(res.body) };
  return res.blob();
}

const greeting = (name: string) => `[mood:excited] ሰላም! እኔ ${name} ነኝ። አንድ ነገር ይንገሩኝ፣ ስሜቴን በፊቴ ይመልከቱ!`;

export function AssistantDemo() {
  const pickId = useAssistantPick();
  const person = useMemo(() => asPortrait(getPerson(pickId) ?? getPerson(DEFAULT_ASSISTANT)!), [pickId]);
  const name = person.name;
  const localName = GEEZ[person.id] ?? person.name;
  const [provider, setProvider] = useState<'addis' | 'gemini'>('addis');
  const speakAs = useMemo(() => (text: string, signal: AbortSignal, mood?: AvatarMood) => speakOnServer(text, signal, mood, voiceFor(person.id), provider === 'addis'), [person.id, provider]);
  const voice = useVoice();
  const [voiceOn, setVoiceOn] = useState(true);
  const [status, setStatus] = useState<ChatStatus>('ready');
  const [source, setSource] = useState<Source>('checking');
  const [notice, setNotice] = useState('');
  const [serverVoiceFailed, setServerVoiceFailed] = useState(false);
  const retryVoice = useRef<number | undefined>(undefined);
  const [voicePause, setVoicePause] = useState('');
  useEffect(() => () => window.clearTimeout(retryVoice.current), []);
  const serverVoice = source === 'live' && !serverVoiceFailed;
  const [browserVoice, setBrowserVoice] = useState(false);
  useEffect(() => {
    if (!canSay()) return;
    const check = () => setBrowserVoice(window.speechSynthesis.getVoices().length > 0);
    check();
    window.speechSynthesis.addEventListener?.('voiceschanged', check);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', check);
  }, []);
  const canSpeak = serverVoice || browserVoice;
  const [input, setInput] = useState('');
  const [log, setLog] = useState<Line[]>(() => [{ id: 0, role: 'assistant', text: greeting(localName) }]);
  const timers = useRef<number[]>([]);
  const request = useRef<AbortController | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const last = log[log.length - 1];

  const assistant = useAvatarAssistant({
    status,
    reply: last.role === 'assistant' ? last.text : '',
    listening: input.trim().length > 0,
    voice,
    speak: !voiceOn || !canSpeak ? false : serverVoice ? speakAs : 'browser',
    speakWhileStreaming: true,
    defaultMood: 'neutral',
    onSpeakError: (error) => {
      const wait = (error as { retryAfter?: number })?.retryAfter;
      setServerVoiceFailed(true);
      window.clearTimeout(retryVoice.current);
      retryVoice.current = window.setTimeout(() => {
        setServerVoiceFailed(false);
        setVoicePause('');
        setNotice('');
      }, Math.min(1800, Math.max(10, wait ?? 20)) * 1000);
      const why = wait && error instanceof Error ? error.message.replace(/^The voice/, `${name}’s voice`) : 'The voice service is busy.';
      setVoicePause(why);
      setNotice(browserVoice ? `${why} Replies use your browser’s voice until then.` : `${why} You can keep chatting in text.`);
    },
  });

  useEffect(() => {
    const controller = new AbortController();
    fetch(CHAT_URL, { signal: controller.signal })
      .then((r) => (r.ok && r.headers.get('content-type')?.includes('json') ? r.json() : null))
      .then((data: { ready?: boolean; provider?: string } | null) => {
        setSource(data?.ready ? 'live' : 'script');
        if (data?.provider === 'gemini') setProvider('gemini');
      })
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

  const [live, setLive] = useState<LiveState | 'off'>('off');
  const liveTalk = useRef<LiveTalk | null>(null);
  const liveTimer = useRef<number | undefined>(undefined);
  const lastSpeaker = useRef<'user' | 'assistant' | null>(null);

  const endLive = () => {
    window.clearTimeout(liveTimer.current);
    liveTalk.current?.close();
    liveTalk.current = null;
    lastSpeaker.current = null;
    setLive('off');
  };

  const startLive = async () => {
    if (!voice) return;
    assistant.stop();
    setNotice('');
    setLive('connecting');
    try {
      const res = await fetch(LIVE_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ person: person.id }) });
      const data = (await res.json().catch(() => null)) as { token?: string; error?: string } | null;
      if (!res.ok || !data?.token) throw new Error(data?.error ?? `The voice service answered ${res.status}.`);
      const token = data.token;
      liveTalk.current = await connectGeminiLive({
        token: async () => token,
        voice,
        onState: (next) => setLive(next === 'closed' ? 'off' : next),
        onTranscript: (role, text) => {
          setLog((l) => {
            const lastLine = l[l.length - 1];
            if (lastSpeaker.current === role && lastLine?.role === role) return [...l.slice(0, -1), { ...lastLine, text: lastLine.text + text }];
            lastSpeaker.current = role;
            return [...l, { id: Date.now() + Math.random(), role, text: text.trimStart() }];
          });
        },
        onError: () => {
          setNotice('The voice chat dropped. Tap the microphone to start again.');
          endLive();
        },
      });
      liveTimer.current = window.setTimeout(() => {
        setNotice('Voice chats end after three minutes. Tap the microphone to talk again.');
        endLive();
      }, 180_000);
    } catch (error) {
      const blocked = error instanceof DOMException && error.name === 'NotAllowedError';
      setNotice(blocked ? 'Allow the microphone to talk out loud.' : `${error instanceof Error ? error.message : 'The voice chat could not start.'} You can still type.`);
      endLive();
    }
  };

  useEffect(() => () => endLive(), []);

  const firstPick = useRef(pickId);
  useEffect(() => {
    if (firstPick.current === pickId) return;
    firstPick.current = pickId;
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    request.current?.abort();
    endLive();
    setStatus('ready');
    setNotice('');
    setLog([{ id: Date.now(), role: 'assistant', text: greeting(localName) }]);
  }, [pickId, localName]);

  const setReply = (id: number, text: string) => setLog((l) => l.map((line) => (line.id === id ? { ...line, text } : line)));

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

  const askModel = async (history: Line[], id: number, progress: { started: boolean }) => {
    const controller = new AbortController();
    request.current = controller;
    const res = await fetch(CHAT_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ person: person.id, messages: history.map(({ role, text }) => ({ role, text })) }),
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
      if (progress.started) return setStatus('ready');
      setNotice(`${error instanceof Error ? error.message : 'The model did not answer.'} Showing a scripted reply.`);
      playScript(question, id + 1, 0);
    });
  };

  const clean = (line: Line) => (line === last ? assistant.text : line.text.replace(/\[\s*mood\s*:[^\]]*\]\s*/gi, ''));

  const talking = live !== 'off' && voice;
  const shownState = !talking ? assistant.state : live === 'speaking' ? 'speaking' : live === 'hearing' ? 'listening' : live === 'connecting' ? 'thinking' : 'idle';
  const avatarProps = talking
    ? { state: shownState, mood: 'happy' as const, ...(live === 'speaking' ? { speech: voice.level, mouth: voice.mouth } : {}) }
    : assistant.avatarProps;

  return (
    <section className="section" id="assistant" aria-labelledby="assistant-title">
      <div className="section-head" data-reveal>
        <p className="kicker" data-stagger>AI assistants</p>
        <h2 id="assistant-title" data-stagger>
          Give your AI a <span className="hl-text">face</span>.
        </h2>
        <p className="section-sub" data-stagger>
          Connect any model and the avatar listens while you type, thinks while it waits, picks its own mood,
          and talks with lips that follow the voice. {provider === 'addis' ? <>{name} here speaks Amharic with Addis AI; yours can use any model.</> : <>{name} here runs on Gemini; yours can use any model.</>}
        </p>
      </div>

      <div className="talk" id="talk" data-reveal>
        <div className="talk-stage" data-stagger>
          <div className="talk-disc">
            <PersonAvatar key={person.id} definition={person} {...avatarProps} lookAt={LOOK_AHEAD} label={`${name}, ${shownState}`} />
          </div>
          <div className="talk-meta" aria-live="polite">
            <span className={`talk-dot is-${shownState}`} />
            {live === 'connecting' ? 'በመገናኘት ላይ…' : live === 'hearing' ? 'እርስዎን በማዳመጥ ላይ' : live === 'listening' ? 'ያናግሩኝ' : shownState === 'speaking' ? 'በመናገር ላይ' : shownState === 'thinking' ? 'በማሰብ ላይ…' : shownState === 'listening' ? 'በማዳመጥ ላይ' : shownState === 'blocked' ? 'ችግር ተፈጥሯል' : 'ዝግጁ'}
            <span className="talk-mood">{live === 'off' ? assistant.mood : 'voice'}</span>
          </div>
          <p className={`talk-source is-${source}`}>
            {source === 'script' ? `${localName} · የሙከራ ማሳያ` : localName}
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
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={`ለ${localName} መልእክት ይጻፉ…`} aria-label={`Message to ${name}`} maxLength={200} />
            {source === 'live' && (
              <button
                type="button"
                className={`talk-mic${live !== 'off' ? ' is-on' : ''}`}
                onClick={() => (live === 'off' ? void startLive() : endLive())}
                aria-pressed={live !== 'off'}
                aria-label={live === 'off' ? `Talk to ${name} with your voice` : 'End the voice chat'}
                title={live === 'off' ? 'Talk with your voice' : 'End the voice chat'}
              >
                <Glyph name={live === 'off' ? 'mic' : 'micOff'} size={18} />
              </button>
            )}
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
              {voicePause && !serverVoice ? voicePause : !canSpeak ? 'This browser can’t speak' : serverVoice ? `መልሶችን በድምፅ ያንብቡ (${provider === 'addis' ? 'Addis AI' : 'Gemini'})` : 'መልሶችን በድምፅ ያንብቡ'}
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

<PersonAvatar definition={asPortrait(getPerson('${person.id}')!)} {...assistant.avatarProps} />`}
        />
      </div>
    </section>
  );
}
