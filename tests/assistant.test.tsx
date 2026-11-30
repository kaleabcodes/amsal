// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { assistantLook, extractMood, moodSegments, MOOD_INSTRUCTIONS, speakable } from '../src/assistant.ts';
import { mountPerson } from '../src/core/dom/person.ts';
import { people } from '../src/core/person/examples.ts';
import { mouthForSpeech, personFrame } from '../src/core/person/render.ts';
import { useAvatarAssistant, type AvatarAssistant, type AvatarAssistantOptions } from '../src/useAvatarAssistant.ts';
import type { Voice } from '../src/voice.ts';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const frame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));

afterEach(() => {
  document.body.innerHTML = '';
});

describe('extractMood', () => {
  it('takes the last valid mood and removes every tag', () => {
    expect(extractMood('[mood:happy] Hi there! [mood:Curious] What next?')).toEqual({ text: 'Hi there! What next?', mood: 'curious' });
    expect(extractMood('[ mood : excited ]Yes!')).toEqual({ text: 'Yes!', mood: 'excited' });
  });

  it('drops unknown moods but keeps the text clean', () => {
    expect(extractMood('[mood:furious] Hmm.')).toEqual({ text: 'Hmm.' });
  });

  it('holds back a tag cut off mid-stream', () => {
    expect(extractMood('[mo').text).toBe('');
    expect(extractMood('[mood:hap').text).toBe('');
    expect(extractMood('Sure. [mood:s').text).toBe('Sure. ');
  });

  it('asks the model for every mood', () => {
    for (const m of ['neutral', 'happy', 'sad', 'excited', 'surprised', 'confused', 'calm', 'proud', 'loving', 'scared']) {
      expect(MOOD_INSTRUCTIONS).toContain(`[mood:${m}]`);
    }
  });
});

describe('moodSegments', () => {
  it('splits a reply where its feeling changes', () => {
    expect(moodSegments('[mood:scared] Oh no! [mood:calm] Breathe. [mood:bogus] Okay.')).toEqual([
      { mood: 'scared', text: 'Oh no!' },
      { mood: 'calm', text: 'Breathe.' },
      { mood: 'calm', text: 'Okay.' },
    ]);
    expect(moodSegments('No tags here')).toEqual([{ text: 'No tags here' }]);
  });
});

describe('assistantLook', () => {
  it('follows the conversation', () => {
    expect(assistantLook({ status: 'ready' })).toBe('idle');
    expect(assistantLook({ status: 'ready', listening: true })).toBe('listening');
    expect(assistantLook({ status: 'submitted' })).toBe('thinking');
    expect(assistantLook({ status: 'streaming' })).toBe('speaking');
    expect(assistantLook({ status: 'ready', voiceSpeaking: true })).toBe('speaking');
    expect(assistantLook({ status: 'ready', justFinished: true })).toBe('done');
    expect(assistantLook({ status: 'error' })).toBe('blocked');
  });
});

describe('speakable', () => {
  it('strips markdown and code a voice would read out', () => {
    expect(speakable('## Steps\n- **Install** it\n```sh\nnpm i\n```\nSee [the docs](https://x.y).')).toBe('Steps Install it See the docs.');
  });
});

describe('speech', () => {
  it('opens the mouth with the voice level', () => {
    expect(mouthForSpeech(0)).toBe(0);
    expect(mouthForSpeech(1)).toBe(1);
    expect(mouthForSpeech(0.5)).toBeGreaterThan(mouthForSpeech(0.2));
    expect(mouthForSpeech(Number.NaN)).toBe(0);
    const quiet = personFrame(people[0], { state: 'speaking', speech: 0, reducedMotion: true });
    const loud = personFrame(people[0], { state: 'speaking', speech: 1, reducedMotion: true });
    expect(JSON.stringify(loud)).not.toBe(JSON.stringify(quiet));
  });

  it('reads a speech function on every frame of a live avatar', async () => {
    const el = document.createElement('div');
    document.body.append(el);
    let level = 0;
    let reads = 0;
    const person = mountPerson(el, { definition: people[0], state: 'speaking', reducedMotion: true, speech: () => (reads++, level) });
    await frame();
    const closed = el.innerHTML;
    level = 1;
    await frame();
    await frame();
    expect(reads).toBeGreaterThan(1);
    expect(el.innerHTML).not.toBe(closed);
    person.destroy();
  });
});

function fakeVoice() {
  const listeners = new Set<(s: boolean) => void>();
  let finish: (() => void) | null = null;
  const played: (Blob | string)[] = [];
  let clock = 0;
  const set = (s: boolean) => listeners.forEach((l) => l(s));
  const voice: Voice = {
    level: () => 0.5,
    speaking: () => !!finish,
    time: () => clock,
    play(source) {
      played.push(source as Blob | string);
      set(true);
      return new Promise<void>((resolve) => {
        finish = () => {
          finish = null;
          set(false);
          resolve();
        };
      });
    },
    say: () => Promise.resolve(),
    attachStream: () => () => {},
    onChange(l) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    stop: () => finish?.(),
    destroy: () => {},
  };
  return { voice, played, finish: () => finish?.(), seek: (seconds: number) => (clock = seconds) };
}

describe('useAvatarAssistant', () => {
  it('starts speaking after the first sentence when speakWhileStreaming is on', async () => {
    const { voice, played, finish } = fakeVoice();
    const spoken: string[] = [];
    function Probe(props: Omit<AvatarAssistantOptions, 'voice' | 'speak'>) {
      useAvatarAssistant({ ...props, voice, speakWhileStreaming: true, speak: async (text) => (spoken.push(text), `${spoken.length}.mp3`) });
      return null;
    }
    const root = createRoot(document.createElement('div'));
    const render = (props: Omit<AvatarAssistantOptions, 'voice' | 'speak'>) => act(async () => root.render(<Probe {...props} />));
    await render({ status: 'submitted' });
    await render({ status: 'streaming', reply: '[mood:happy] Hello there, friend! And' });
    await act(async () => {});
    expect(spoken).toEqual(['Hello there, friend!']);
    expect(played).toEqual(['1.mp3']);
    await render({ status: 'streaming', reply: '[mood:happy] Hello there, friend! And here is the rest of it.' });
    await render({ status: 'ready', reply: '[mood:happy] Hello there, friend! And here is the rest of it.' });
    await act(async () => finish());
    await act(async () => {});
    expect(spoken).toEqual(['Hello there, friend!', 'And here is the rest of it.']);
    expect(played).toEqual(['1.mp3', '2.mp3']);
    await act(async () => finish());
    await act(async () => root.unmount());
  });

  it('shapes the mouth from visemes returned with the audio, in step with playback', async () => {
    const { voice, played, finish, seek } = fakeVoice();
    let out!: AvatarAssistant;
    const cues = [
      { start: 0, end: 0.2, shape: 'PP' as const },
      { start: 0.2, end: 0.5, shape: 'aa' as const },
    ];
    function Probe(props: Omit<AvatarAssistantOptions, 'voice' | 'speak'>) {
      out = useAvatarAssistant({ ...props, voice, speak: async () => ({ audio: 'hi.mp3', visemes: cues }) });
      return null;
    }
    const root = createRoot(document.createElement('div'));
    await act(async () => root.render(<Probe status="submitted" />));
    await act(async () => root.render(<Probe status="streaming" reply="[mood:happy] Hi!" />));
    await act(async () => root.render(<Probe status="ready" reply="[mood:happy] Hi!" />));
    await act(async () => {});
    expect(played).toEqual(['hi.mp3']);
    const viseme = out.avatarProps.viseme!;
    seek(0.1);
    expect(viseme()).toBe('PP');
    seek(0.3);
    expect(viseme()).toBe('aa');
    seek(0.7);
    expect(viseme()).toBeUndefined();
    await act(async () => finish());
    seek(0.1);
    expect(viseme()).toBeUndefined();
    await act(async () => root.unmount());
  });

  it('thinks, reads the reply aloud in its mood, then is done', async () => {
    const { voice, played, finish } = fakeVoice();
    let out!: AvatarAssistant;
    const spoken: string[] = [];
    function Probe(props: Omit<AvatarAssistantOptions, 'voice' | 'speak'>) {
      out = useAvatarAssistant({ ...props, voice, doneFor: 50, speak: async (text) => (spoken.push(text), 'tts.mp3') });
      return null;
    }
    const host = document.createElement('div');
    const root = createRoot(host);
    const render = (props: Omit<AvatarAssistantOptions, 'voice' | 'speak'>) => act(async () => root.render(<Probe {...props} />));

    await render({ status: 'ready' });
    expect(out.state).toBe('idle');
    await render({ status: 'ready', listening: true });
    expect(out.state).toBe('listening');
    await render({ status: 'submitted', reply: '' });
    expect(out.state).toBe('thinking');
    await render({ status: 'streaming', reply: '[mood:happy] Hello **there**' });
    expect(out.state).toBe('speaking');
    expect(out.mood).toBe('happy');
    expect(out.text).toBe('Hello **there**');
    await render({ status: 'ready', reply: '[mood:happy] Hello **there**' });
    await act(async () => {});
    expect(spoken).toEqual(['Hello there']);
    expect(played).toEqual(['tts.mp3']);
    expect(out.state).toBe('speaking');
    expect(out.avatarProps.speech).toBe(voice.level);

    await act(async () => finish());
    expect(out.state).toBe('done');
    expect(out.avatarProps.speech).toBeUndefined();
    await act(() => new Promise((r) => setTimeout(r, 80)));
    expect(out.state).toBe('idle');
    expect(out.mood).toBe('happy');
    await act(async () => root.unmount());
  });

  it('does not read a cancelled partial reply when the chat returns to ready', async () => {
    const { voice, played } = fakeVoice();
    let assistant!: AvatarAssistant;
    function Probe({ status }: { status: AvatarAssistantOptions['status'] }) {
      assistant = useAvatarAssistant({ status, reply: 'Partial answer', voice, speak: async () => 'clip.mp3' });
      return null;
    }
    const root = createRoot(document.createElement('div'));
    await act(async () => root.render(<Probe status="streaming" />));
    await act(async () => assistant.stop());
    await act(async () => root.render(<Probe status="ready" />));
    expect(played).toEqual([]);
    expect(assistant.state).toBe('idle');
    await act(async () => root.unmount());
  });

  it('keeps the mood on the face after a reply, with no celebration by default', async () => {
    let out!: AvatarAssistant;
    function Probe(props: AvatarAssistantOptions) {
      out = useAvatarAssistant(props);
      return null;
    }
    const root = createRoot(document.createElement('div'));
    await act(async () => root.render(<Probe status="submitted" />));
    await act(async () => root.render(<Probe status="streaming" reply="[mood:proud] You shipped it!" />));
    await act(async () => root.render(<Probe status="ready" reply="[mood:proud] You shipped it!" />));
    expect(out.state).toBe('idle');
    expect(out.mood).toBe('proud');
    await act(async () => root.unmount());
  });

  it('mouths the reply when the browser has no voice to read it', async () => {
    const { voice } = fakeVoice();
    let out!: AvatarAssistant;
    function Probe(props: Omit<AvatarAssistantOptions, 'voice'>) {
      out = useAvatarAssistant({ ...props, voice, speak: 'browser' });
      return null;
    }
    const root = createRoot(document.createElement('div'));
    await act(async () => root.render(<Probe status="submitted" />));
    await act(async () => root.render(<Probe status="streaming" reply="[mood:calm] Take a breath." />));
    await act(async () => root.render(<Probe status="ready" reply="[mood:calm] Take a breath." />));
    await act(async () => {});
    expect(out.state).toBe('speaking');
    expect(out.speaking).toBe(true);
    expect(out.avatarProps.speech).toBeUndefined();
    await act(() => new Promise((r) => setTimeout(r, 1200)));
    expect(out.state).toBe('idle');
    expect(out.mood).toBe('calm');
    await act(async () => root.unmount());
  });

  it('shows the error as blocked and works silently without a voice', async () => {
    let out!: AvatarAssistant;
    function Probe(props: AvatarAssistantOptions) {
      out = useAvatarAssistant(props);
      return null;
    }
    const root = createRoot(document.createElement('div'));
    await act(async () => root.render(<Probe status="streaming" reply="[mood:sad] Sorry" />));
    expect(out.state).toBe('speaking');
    expect(out.mood).toBe('sad');
    await act(async () => root.render(<Probe status="error" reply="[mood:sad] Sorry" />));
    expect(out.state).toBe('blocked');
    await act(async () => root.unmount());
  });
});
