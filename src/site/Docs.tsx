'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AVATAR_MOODS } from '../core/types';
import { HAIR_STYLES, OUTFIT_STYLES, ACCESSORY_KINDS, LEGACY_PORTRAITS, asPortrait, personImageUrl, FACE_CONTROLS, EYE_SHAPES, NOSE_STYLES, LIP_SHAPES } from '../core';
import { getPerson } from '../examples';
import { version } from '../../package.json';
import { personImage } from './art';
import { CodeBlock, Command, Glyph, InstallCommand, NPM, REPO } from './parts';
import { personLink } from '../peopleShare';
import { href } from './router';

const SECTIONS: { id: string; label: string; group: string; keys: string }[] = [
  { id: 'intro', label: 'Introduction', group: 'Getting started', keys: 'overview about what svg' },
  { id: 'install', label: 'Installation', group: 'Getting started', keys: 'npm pnpm yarn bun setup quick start' },
  { id: 'portraits', label: 'Portraits & recipes', group: 'Getting started', keys: 'geometry iris stable identity gallery face shape team save viseme compatibility' },
  { id: 'ai-skill', label: 'AI skill', group: 'Getting started', keys: 'codex coding agent install skill prompt SKILL.md' },
  { id: 'react', label: 'React', group: 'Frameworks', keys: 'personavatar component jsx tsx' },
  { id: 'next', label: 'Next.js', group: 'Frameworks', keys: 'nextjs server components ssr app router' },
  { id: 'native', label: 'React Native', group: 'Frameworks', keys: 'expo ios android mobile touch' },
  { id: 'html', label: 'HTML & web component', group: 'Frameworks', keys: 'amsal-person element script vue svelte angular wordpress' },
  { id: 'frameworks', label: 'Vue, Svelte & Angular', group: 'Frameworks', keys: 'vue svelte angular solid web component custom element' },
  { id: 'dom', label: 'Vanilla JS', group: 'Frameworks', keys: 'mountperson dom javascript typescript' },
  { id: 'assistant', label: 'AI assistant', group: 'AI', keys: 'chat llm model useavatarassistant mood instructions gemini claude openai' },
  { id: 'voice', label: 'Voice & lip-sync', group: 'AI', keys: 'speech tts audio createvoice talk mouth' },
  { id: 'recipes', label: 'Lip-sync recipes', group: 'AI', keys: 'elevenlabs azure headtts kokoro gemini live openai realtime microphone voice chat streaming' },
  { id: 'options', label: 'Options', group: 'Reference', keys: 'props api followpointer lookat material speech' },
  { id: 'states', label: 'States & moods', group: 'Reference', keys: 'thinking speaking done happy sad emotion expression' },
  { id: 'contract', label: 'Person format', group: 'Reference', keys: 'json definition schema hair outfit accessories validate' },
  { id: 'performance', label: 'Lists & performance', group: 'Reference', keys: 'avatarimage grid directory fast detail low phone' },
  { id: 'schema', label: 'JSON Schema', group: 'Reference', keys: 'schema autocomplete editor vscode validation ai' },
  { id: 'exports', label: 'Package exports', group: 'Reference', keys: 'imports entry points modules' },
  { id: 'export-files', label: 'GIF, video & Lottie', group: 'Reference', keys: 'export mp4 webm animation studio download' },
];
const GROUPS = [...new Set(SECTIONS.map((s) => s.group))];
const FACES = ['selam', 'tesfaye', 'almaz'].map((id) => getPerson(id)!).filter(Boolean);

const portraitLinks = Object.keys(LEGACY_PORTRAITS).map(id => {
  const person = asPortrait(getPerson(id)!);
  return {
    name: person.name,
    image: personImageUrl(person),
    href: personLink('/studio', person, { state: 'idle', mood: 'neutral', material: 'flat' }),
  };
});

const STATES = ['idle', 'thinking', 'working', 'waiting', 'blocked', 'done', 'listening', 'reading', 'speaking', 'surprised', 'stretching', 'sleeping'];

export function Docs() {
  const [active, setActive] = useState('intro');
  const [menuOpen, setMenuOpen] = useState(false);
  const progress = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const go = () => {
      setMenuOpen(false);
      const id = decodeURIComponent(window.location.hash.slice(1));
      const el = id ? document.getElementById(id) : null;
      if (el) el.scrollIntoView({ block: 'start' });
    };
    go();
    window.addEventListener('hashchange', go);
    return () => window.removeEventListener('hashchange', go);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-120px 0px -65% 0px' },
    );
    for (const s of SECTIONS) {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.current?.style.setProperty('--p', String(max > 0 ? Math.min(1, window.scrollY / max) : 0));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const current = SECTIONS.find((s) => s.id === active) ?? SECTIONS[0];

  return (
    <main className="docs" id="main" tabIndex={-1}>
      <aside className="docs-side" aria-label="Documentation">
        <DocsNav active={active} shortcut />
      </aside>

      <div className="docs-bar">
        <button type="button" className="docs-bar-btn" onClick={() => setMenuOpen(true)} aria-haspopup="dialog" aria-expanded={menuOpen}>
          <Glyph name="menu" size={17} />
          <span className="docs-bar-group">{current.group}</span>
          <span className="docs-bar-sep" aria-hidden="true">/</span>
          <strong>{current.label}</strong>
          <Glyph name="chevron" size={16} />
        </button>
        <span className="docs-bar-progress" ref={progress} aria-hidden="true" />
      </div>
      {menuOpen && <DocsSheet active={active} onClose={() => setMenuOpen(false)} />}

      <article className="docs-body">
        <Section id="intro" kicker="Documentation" title="Amsal">
          <div className="docs-hero">
            <div className="docs-hero-text">
              <p className="docs-lede">
                Amsal draws animated, customizable people as SVG. A person is a small JSON definition: skin, hair,
                face, outfit and accessories. The runtime adds the rest: shading, blinking, gaze, expressions, and
                states like <code>thinking</code> or <code>done</code>.
              </p>
              <div className="docs-badges">
                <a href={NPM} target="_blank" rel="noreferrer">
                  <Glyph name="npm" size={14} /> v{version}
                </a>
                <span>MIT</span>
                <span>TypeScript</span>
                <span>Zero dependencies</span>
              </div>
            </div>
            <div className="docs-faces" aria-hidden="true">
              {FACES.map((p) => (
                <img key={p.id} src={personImage(p)} alt="" width={96} height={96} />
              ))}
            </div>
          </div>
          <div className="docs-cards">
            <a href={href('docs', 'install')} className="docs-card">
              <span className="docs-card-icon"><Glyph name="bolt" /></span>
              <strong>Quick start</strong>
              <span>Install and render a person in a minute.</span>
              <Glyph name="arrow" size={16} />
            </a>
            <a href={href('docs', 'ai-skill')} className="docs-card">
              <span className="docs-card-icon"><Glyph name="code" /></span>
              <strong>Install the AI skill</strong>
              <span>Use Codex to add Amsal avatars to your app.</span>
              <Glyph name="arrow" size={16} />
            </a>
            <a href={href('studio')} className="docs-card">
              <span className="docs-card-icon"><Glyph name="wand" /></span>
              <strong>Design in the Studio</strong>
              <span>Build a person visually and copy the code.</span>
              <Glyph name="arrow" size={16} />
            </a>
            <a href={href('docs', 'assistant')} className="docs-card">
              <span className="docs-card-icon"><Glyph name="spark" /></span>
              <strong>Give your AI a face</strong>
              <span>Moods, states and lip-sync for any model.</span>
              <Glyph name="arrow" size={16} />
            </a>
          </div>
        </Section>

        <Section id="install" title="Installation">
          <p>Install the package with your package manager. React, React Native and react-native-svg are optional peer dependencies: install only what your app uses.</p>
          <InstallCommand />
          <Callout>
            The core (<code>amsal-avatars</code>) has no dependencies and no DOM requirement, so you can render SVG strings on a server, in a worker or at build time.
          </Callout>
        </Section>

        <Section id="portraits" title="Portraits & recipes">
          <p>Choose a portrait under Studio → Face, or use <code>asPortrait</code> with a cast member or saved definition. Use a stable account ID when the person’s display name may change.</p>
          <nav className="docs-portraits" aria-label="Edit a portrait in Studio">
            {portraitLinks.map(portrait => (
              <a key={portrait.name} href={portrait.href} aria-label={`Edit ${portrait.name} in Studio`}>
                <img src={portrait.image} width="96" height="96" loading="lazy" alt="" />
                <span>{portrait.name}</span>
              </a>
            ))}
          </nav>
          <CodeBlock file="TeamMember.tsx" code={`import { asPortrait, personFromId, personImageUrl } from 'amsal-avatars';

const member = asPortrait(personFromId('account-42', 'Hirut'));
const image = personImageUrl(member);
export function TeamMember() {
  return <span><img src={image} alt="" width={48} height={48} /> {member.name}</span>;
}`} />
          <p>Try the <a href="https://github.com/kaleabcodes/amsal-avatars/tree/main/examples/portraits">team directory and save-form example</a>, or run the <a href="https://github.com/kaleabcodes/amsal-avatars/tree/main/examples/ai-assistant">talking assistant</a>. The portrait example includes matching views and a four-person recognition exercise.</p>
          <Table head={['Feature', 'Browser / React', 'React Native']} rows={[
            ['Portraits, iris color, timed mouth shapes', 'Supported', 'Supported'],
            ['Flat / Porcelain / Cut Paper', 'All three', 'Flat'],
            ['Gaze input', 'Pointer or coordinates', 'TouchGazeArea or coordinates'],
            ['Recording and animated file export', 'Studio, subject to codec support', 'Play exported assets in your app'],
          ]} />
        </Section>

        <Section id="ai-skill" title="AI skill">
          <p>Give Codex the Amsal integration skill to help it choose a renderer, customize a character, and connect animations to events in your app.</p>
          <h3>Install in your project</h3>
          <p>Run this from your project root. It installs the skill for Codex in this project.</p>
          <CodeBlock lang="Shell" code={`mkdir -p .agents/skills/amsal-avatars
curl -fsSL https://amsal.kaleabcodes.dev/skills/amsal-avatars/SKILL.md -o .agents/skills/amsal-avatars/SKILL.md`} />
          <p>You can also <a href={`${import.meta.env.BASE_URL}skills/amsal-avatars/SKILL.md`} download="SKILL.md">download SKILL.md</a> and save it in <code>.agents/skills/amsal-avatars/</code>.</p>
          <h3>Use the skill</h3>
          <p>Open Codex in that project and mention <code>$amsal-avatars</code> in a prompt. For example, try this in a React app with a save form.</p>
          <CodeBlock lang="Prompt" code="Use $amsal-avatars to add Hirut beside my save button. Show working while the save is pending, done on success, and blocked on error." />
        </Section>

        <Section id="react" title="React">
          <p><code>&lt;PersonAvatar /&gt;</code> mounts a live, animated person. Use a ready-made one from <code>amsal-avatars/examples</code>, or a definition from the studio.</p>
          <CodeBlock
            file="Avatar.tsx"
            code={`import { PersonAvatar } from 'amsal-avatars/react';
import { definePerson } from 'amsal-avatars';
import kai from './kai.json';

const person = definePerson(kai); // checked and typed

export function Avatar({ busy }: { busy: boolean }) {
  return (
    <PersonAvatar
      definition={person}
      state={busy ? 'working' : 'idle'}
      mood="happy"
      material="flat"
      followPointer
      size={160}
    />
  );
}`}
          />
        </Section>

        <Section id="next" title="Next.js">
          <p>
            <code>amsal-avatars/react</code> is marked <code>'use client'</code>, so you can use it straight from server components.
            On the server it renders a still SVG; the person starts moving once the page hydrates, with no layout shift.
          </p>
          <CodeBlock
            file="app/page.tsx"
            code={`import { PersonAvatar } from 'amsal-avatars/react';
import { getPerson } from 'amsal-avatars/examples';

export default function Page() {
  return <PersonAvatar definition={getPerson('selam')!} state="speaking" followPointer size={200} />;
}`}
          />
        </Section>

        <Section id="native" title="React Native">
          <p>Uses react-native-svg. Works with Expo and bare React Native on iOS and Android.</p>
          <Command command="npx expo install amsal-avatars react-native-svg" />
          <CodeBlock
            file="App.tsx"
            code={`import { PersonAvatar, TouchGazeArea } from 'amsal-avatars/native';
import { getPerson } from 'amsal-avatars/examples';

export default function App() {
  return (
    <TouchGazeArea style={{ flex: 1 }}>
      <PersonAvatar definition={getPerson('kai')!} state="thinking" followTouch size={120} />
    </TouchGazeArea>
  );
}`}
          />
          <Callout>The <code>porcelain</code> and <code>paper</code> finishes are web-only; phones draw them flat. Not on Expo? Run <code>npm install amsal-avatars react-native-svg</code>, then <code>pod install</code>.</Callout>
        </Section>

        <Section id="html" title="HTML & web component">
          <p>No build step. The <code>&lt;amsal-person&gt;</code> element works in plain pages, WordPress, and Vue, Svelte or Angular templates.</p>
          <CodeBlock
            file="index.html"
            code={`<script type="module" src="https://unpkg.com/amsal-avatars/lib/element.js"></script>

<!-- One of the cast -->
<amsal-person preset="dawit" state="working" mood="happy" follow-pointer style="width: 160px"></amsal-person>

<!-- Your own, from a JSON file -->
<amsal-person src="/avatars/kai.json"></amsal-person>`}
          />
        </Section>

        <Section id="frameworks" title="Vue, Svelte & Angular">
          <p>
            Every framework renders custom elements, so <code>&lt;amsal-person&gt;</code> works everywhere. Import the element once,
            then use it in templates. Pass a person with the <code>preset</code> or <code>src</code> attribute, or set the{' '}
            <code>definition</code> property; <code>state</code>, <code>mood</code> and <code>expression</code> can change at any time.
          </p>
          <CodeBlock
            file="Avatar.vue"
            code={`<script setup>
import 'amsal-avatars/element';
defineProps({ busy: Boolean });
</script>

<template>
  <amsal-person preset="selam" :state="busy ? 'working' : 'idle'" mood="happy" follow-pointer style="width: 160px" />
</template>`}
          />
          <CodeBlock
            file="Avatar.svelte"
            code={`<script>
  import 'amsal-avatars/element';
  export let busy = false;
</script>

<amsal-person preset="selam" state={busy ? 'working' : 'idle'} mood="happy" follow-pointer style="width: 160px" />`}
          />
          <CodeBlock
            file="avatar.component.ts"
            code={`import { Component, CUSTOM_ELEMENTS_SCHEMA, input } from '@angular/core';
import 'amsal-avatars/element';

@Component({
  selector: 'app-avatar',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: \`<amsal-person preset="selam" [attr.state]="busy() ? 'working' : 'idle'" mood="happy" style="width: 160px"></amsal-person>\`,
})
export class AvatarComponent { busy = input(false); }`}
          />
          <Callout>Vue needs to be told <code>amsal-person</code> is a custom element: set <code>compilerOptions.isCustomElement</code> to <code>(tag) =&gt; tag === 'amsal-person'</code> in your Vue plugin options.</Callout>
        </Section>

        <Section id="dom" title="Vanilla JS">
          <p>For any framework, mount a person into an element and update it later.</p>
          <CodeBlock
            file="avatar.ts"
            code={`import { mountPerson } from 'amsal-avatars/dom';
import { getPerson } from 'amsal-avatars/examples';

const avatar = mountPerson(document.querySelector('#avatar')!, {
  definition: getPerson('nova')!,
  followPointer: true,
});

avatar.update({ state: 'done', mood: 'excited' });
// later: avatar.destroy();`}
          />
          <p>Need a plain image? <code>renderPersonSvg(definition, options)</code> from <code>amsal-avatars</code> returns an SVG string.</p>
        </Section>

        <Section id="assistant" title="AI assistant">
          <p>
            Make an avatar the face of your AI. <code>useAvatarAssistant</code> reads where the chat is and what the model wrote: the
            avatar listens while the user types, thinks while the request is out, speaks while the reply streams or is read aloud, and
            shows the mood the model picked. It never calls a model itself, so it works with any provider.
          </p>
          <Table
            head={['Conversation', 'Avatar state']}
            rows={[
              ['listening', 'The user is typing or talking.'],
              ['thinking', 'Request sent; waiting for the reply (or for its audio, when a voice reads it).'],
              ['speaking', 'The reply is streaming in, or being read aloud with lip-sync.'],
              ['idle', 'After the reply, keeping the mood the model chose.'],
              ['blocked', 'The request failed.'],
            ]}
          />
          <h3>1. Ask the model for moods</h3>
          <p>
            Add <code>MOOD_INSTRUCTIONS</code> to your system prompt. The model then starts replies with a tag like <code>[mood:happy]</code>, and
            adds another where its feeling changes (<code>[mood:scared] Oh no! [mood:calm] Let's fix it.</code>). The hook removes the tags from
            the text, and when it reads the reply aloud the face changes at the same point in the sentence.
          </p>
          <CodeBlock
            file="app/api/chat/route.ts"
            code={`import { anthropic } from '@ai-sdk/anthropic';
import { convertToModelMessages, createUIMessageStreamResponse, streamText, toUIMessageStream, type UIMessage } from 'ai';
import { MOOD_INSTRUCTIONS } from 'amsal-avatars/assistant';

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();
  const result = streamText({
    model: anthropic('claude-sonnet-5-5'),
    instructions: \`You are Selam, a warm, concise assistant.\\n\\n\${MOOD_INSTRUCTIONS}\`,
    messages: await convertToModelMessages(messages),
  });
  return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) });
}`}
          />
          <h3>2. Connect the avatar</h3>
          <CodeBlock
            file="app/page.tsx"
            code={`'use client';
import { useChat } from '@ai-sdk/react';
import { getPerson } from 'amsal-avatars/examples';
import { PersonAvatar, useAvatarAssistant, useVoice } from 'amsal-avatars/react';

const textOf = (m: { parts: { type: string; text?: string }[] }) =>
  m.parts.map((p) => (p.type === 'text' ? p.text : '')).join('');

export default function Chat() {
  const { messages, sendMessage, status } = useChat();
  const voice = useVoice();
  const last = messages.at(-1);
  const assistant = useAvatarAssistant({
    status,
    reply: last?.role === 'assistant' ? textOf(last) : '',
    voice,                // omit for a silent assistant
  });

  return <PersonAvatar definition={getPerson('selam')!} {...assistant.avatarProps} followPointer />;
  // assistant.text is the reply without its mood tags.
}`}
          />
          <Table
            head={['Option', 'Description']}
            rows={[
              ['status', "'ready' | 'submitted' | 'streaming' | 'error', e.g. useChat().status."],
              ['reply', 'The latest assistant reply as the model wrote it, tags included.'],
              ['listening', 'True while the user types or talks.'],
              ['voice', 'A Voice from useVoice(), to read replies aloud.'],
              ['speak', "'browser' (default with a voice), false, or (text, signal, mood) => Promise<Blob | string> for your own text-to-speech."],
              ['defaultMood', 'The mood before the model picks one. Default neutral.'],
              ['doneFor', 'Show the done celebration for this long after each reply, ms. Default 0 (off): good for task-style assistants.'],
            ]}
          />
          <p>
            Not using React? <code>amsal-avatars/assistant</code> has the same logic as plain functions: <code>assistantLook</code>,{' '}
            <code>extractMood</code> and <code>speakable</code>. A complete Next.js app is in{' '}
            <a href={`${REPO}/tree/main/examples/ai-assistant`} target="_blank" rel="noreferrer">examples/ai-assistant</a>.
          </p>
        </Section>

        <Section id="voice" title="Voice & lip-sync">
          <p>
            A Voice plays speech and listens to it, so the mouth follows the real sound. Pass its <code>level</code> function as the
            avatar's <code>speech</code> and its <code>mouth</code> function as <code>mouth</code>: both are read on every frame, with no
            re-renders.
          </p>
          <CodeBlock
            file="voice.ts"
            code={`import { createVoice } from 'amsal-avatars/voice';
import { mountPerson } from 'amsal-avatars/dom';

const voice = createVoice();
const avatar = mountPerson(el, { definition, state: 'speaking', speech: voice.level, mouth: voice.mouth });

await voice.say('Hello!');                       // the browser's built-in voice
await voice.play(await (await fetch('/api/tts', { method: 'POST', body: text })).blob()); // any TTS service
const detach = voice.attachStream(remoteStream); // a live call, e.g. a realtime voice API`}
          />
          <Callout>
            Text-to-speech audio is measured exactly. The browser's built-in voice can't be measured, so <code>say</code> moves the mouth in a
            talking rhythm instead. Browsers only play sound after the user has interacted with the page, so start speaking from a click or a
            reply to one.
          </Callout>
          <h3>Lips that read the sound</h3>
          <p>
            <code>voice.mouth</code> reads each moment of the audio and shapes the lips for it: the jaw opens on “aa”, the lips spread on
            “ee” and round on “oo”, and the teeth meet on “s”, “sh” and “f”. It needs nothing but the audio, so it works with any voice, a
            live call or a microphone, in any language. The avatar smooths the result the way a mouth moves: it opens fast and closes a
            little slower, so fast syllables don’t clap shut, and it seals fully on “m”, “b” and “p”.
          </p>
          <CodeBlock
            file="mouth.ts"
            code={`import { analyzeSpeech } from 'amsal-avatars';

// Your own audio pipeline: read a block of samples and set the mouth yourself.
analyser.getFloatTimeDomainData(samples);
const { mouth, level } = analyzeSpeech(samples, audioContext.sampleRate);
avatar.update({ mouth, speech: level });`}
          />
          <Callout>
            <code>useAvatarAssistant</code> does this for you whenever your <code>speak</code> function returns plain audio. When it returns
            visemes too, those exact shapes win, read 40 ms ahead of the audio so the lips lead the sound slightly, as real lips do.
          </Callout>
          <h3>Exact lip shapes</h3>
          <p>
            The voice level opens and closes the mouth. For the right shape for each sound, give the avatar <strong>visemes</strong>: the 15
            standard mouth shapes (<code>sil PP FF TH DD kk CH SS nn RR aa E ih oh ou</code>) used by Meta’s lip sync and many speech
            services. Turn your provider’s timing data into cues with an adapter, then show the cue for the moment the audio has reached.
            Gaps between cues fall back to the voice level.
          </p>
          <CodeBlock
            file="lipsync.ts"
            code={`import { visemeAt, visemesFromAzure, visemesFromCharacters, visemesFromWords, visemesFromText } from 'amsal-avatars';

// Azure Speech: collect the synthesizer's visemeReceived events.
const cues = visemesFromAzure(events);           // [{ audioOffset, visemeId }]
// ElevenLabs "with timestamps": the alignment object.
const cues = visemesFromCharacters(alignment);   // { characters, character_start_times_seconds, … }
// Any service with word timings, or just the text and how long it takes.
const cues = visemesFromWords(words);            // [{ word, start, end }]
const cues = visemesFromText(text, 0, duration);

avatar.update({ viseme: () => visemeAt(cues, voice.time()) });`}
          />
          <p>
            With <code>useAvatarAssistant</code>, return the cues with the audio from your <code>speak</code> function and the avatar follows
            them while that audio plays:
          </p>
          <CodeBlock
            file="app/page.tsx"
            code={`useAvatarAssistant({
  status, reply, voice,
  speak: async (text, signal) => {
    const { audio, alignment } = await (await fetch('/api/tts', { method: 'POST', body: text, signal })).json();
    return { audio: base64ToBlob(audio), visemes: visemesFromCharacters(alignment) };
  },
});`}
          />
          <Callout>
            The older names still work: <code>closed</code>, <code>wide</code>, <code>round</code> and <code>open</code>.{' '}
            <code>voice.time()</code> is the playback position in seconds, so seeking and pausing stay in step.
          </Callout>
        </Section>

        <Section id="recipes" title="Lip-sync recipes">
          <p>
            Every recipe below gives the avatar a mouth that follows the speech. Pick the one that matches your voice provider. While a
            person talks, they also nod on stressed words, raise their brows when the voice rises, and blink at pauses, all from the
            sound.
          </p>
          <h3>Any voice that returns audio</h3>
          <p>
            Gemini, OpenAI, Google Cloud, your own server: return the audio and the lips read the sound. Nothing else to set up, in any
            language.
          </p>
          <CodeBlock
            file="app/page.tsx"
            code={`useAvatarAssistant({
  status, reply, voice,
  speakWhileStreaming: true, // start talking after the first sentence
  speak: async (text, signal) => (await fetch('/api/tts', { method: 'POST', body: text, signal })).blob(),
});`}
          />
          <h3>ElevenLabs, with exact timing</h3>
          <CodeBlock
            file="app/api/tts/route.ts"
            code={`const res = await fetch(\`https://api.elevenlabs.io/v1/text-to-speech/\${VOICE_ID}/with-timestamps\`, {
  method: 'POST',
  headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY!, 'content-type': 'application/json' },
  body: JSON.stringify({ text, model_id: 'eleven_flash_v2_5' }),
});
const { audio_base64, alignment } = await res.json();
return Response.json({ audio: audio_base64, alignment });

// in the page: speak returns { audio: base64ToBlob(audio), visemes: visemesFromCharacters(alignment) }`}
          />
          <h3>Azure Speech, with visemes</h3>
          <CodeBlock
            file="azure.ts"
            code={`const events = [];
synthesizer.visemeReceived = (_, e) => events.push({ audioOffset: e.audioOffset, visemeId: e.visemeId });
// after synthesis: return { audio, visemes: visemesFromAzure(events) }`}
          />
          <h3>HeadTTS, free in the browser</h3>
          <p>
            <a className="text-link" href="https://github.com/met4citizen/HeadTTS" target="_blank" rel="noreferrer">HeadTTS</a> runs the
            Kokoro voice model in the browser, with no API key, and returns exact mouth shapes. English only.
          </p>
          <CodeBlock
            file="headtts.ts"
            code={`import { HeadTTS } from '@met4citizen/headtts';
import { visemesFromHeadTTS } from 'amsal-avatars';

const tts = new HeadTTS({ endpoints: ['webgpu', 'wasm'], audioCtx: new AudioContext() });
await tts.connect();

useAvatarAssistant({
  status, reply, voice,
  speak: async (text) => {
    const [message] = await tts.synthesize({ input: text });
    return { audio: message.data.audio, visemes: visemesFromHeadTTS(message.data) };
  },
});`}
          />
          <h3>Talk out loud with Gemini Live</h3>
          <p>
            A real voice conversation: the visitor talks into the microphone, the person answers out loud, and stops when interrupted.
            Your server makes a one-time token so the API key never reaches the browser.
          </p>
          <CodeBlock
            file="app/api/live-token/route.ts"
            code={`export async function POST() {
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/auth_tokens', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY! },
    body: JSON.stringify({
      uses: 1,
      expireTime: new Date(Date.now() + 10 * 60_000).toISOString(),
      newSessionExpireTime: new Date(Date.now() + 60_000).toISOString(),
      bidiGenerateContentSetup: {
        model: 'models/gemini-3.8-live',
        generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } } },
        systemInstruction: { parts: [{ text: 'You are Selam, a friendly assistant.' }] },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
      },
    }),
  });
  const { name } = await res.json();
  return Response.json({ token: name });
}`}
          />
          <CodeBlock
            file="voice-chat.tsx"
            code={`import { connectGeminiLive } from 'amsal-avatars/live';

const talk = await connectGeminiLive({
  token: async () => (await (await fetch('/api/live-token', { method: 'POST' })).json()).token,
  voice,                                   // from useVoice(): the lips follow the answer
  onState: (state) => setLive(state),      // connecting, listening, hearing, speaking, closed
  onTranscript: (role, text) => append(role, text),
});

<PersonAvatar definition={selam} state={live === 'speaking' ? 'speaking' : live === 'hearing' ? 'listening' : 'idle'}
  speech={voice.level} mouth={voice.mouth} />

talk.close();`}
          />
          <h3>Talk out loud with OpenAI Realtime</h3>
          <p>
            Same idea over WebRTC: your server mints a client secret, and the browser connects with it. The answer plays through the
            voice, so the lips follow it.
          </p>
          <CodeBlock
            file="app/api/realtime-token/route.ts"
            code={`export async function POST() {
  const res = await fetch('https://api.openai.com/v1/realtime/client_secrets', {
    method: 'POST',
    headers: { Authorization: \`Bearer \${process.env.OPENAI_API_KEY}\`, 'content-type': 'application/json' },
    body: JSON.stringify({ session: { type: 'realtime', model: 'gpt-realtime-2.1', audio: { output: { voice: 'marin' } } } }),
  });
  const { value } = await res.json();
  return Response.json({ token: value });
}

// in the browser
const talk = await connectOpenAIRealtime({ token: getToken, voice, onState: setLive, onTranscript });`}
          />
          <Callout>
            Try both in the <a className="text-link" href="/#assistant">AI demo</a>: type to chat, or press the microphone to talk out
            loud. In the <a className="text-link" href="/studio">studio</a>, the Voice tab makes any person say a line and downloads it
            as a video with sound.
          </Callout>
        </Section>

        <Section id="options" title="Options">
          <p>Shared by <code>&lt;PersonAvatar /&gt;</code> and <code>mountPerson</code>. The React component also takes <code>size</code>, <code>className</code> and <code>style</code>.</p>
          <Table
            head={['Option', 'Type', 'Description']}
            rows={[
              ['definition', 'PersonDefinition', 'The person to draw. Required.'],
              ['state', 'AvatarState', 'What they are doing. Default idle.'],
              ['mood', 'AvatarMood', 'How they feel. Default neutral.'],
              ['material', "'flat' | 'porcelain' | 'paper'", 'The finish. Default flat.'],
              ['followPointer', 'boolean', 'Look at the mouse, pen or finger anywhere on the page.'],
              ['lookAt', '{ x, y } | null', 'A fixed look direction, -1 to 1 per axis. Wins over the pointer.'],
              ['holdGaze', 'boolean', 'Keep the current look as it is.'],
              ['yaw / pitch', 'number', 'Viewing angle in radians.'],
              ['reducedMotion', "boolean | 'system'", "Force reduced motion on or off. Default follows the system setting."],
              ['still', 'boolean', 'One fixed pose, no animation.'],
              ['label', 'string', 'Accessible name. Defaults to the person’s name; "" marks it decorative.'],
              ['speech', 'number | () => number', 'Voice level 0 to 1 that moves the mouth. Pass a Voice’s level for lip-sync.'],
              ['expression', 'FaceExpression | () => FaceExpression', 'Face controls over the mood, 0 to 1 each, e.g. { eyeBlinkRight: 1 } to wink. See States & moods.'],
            ]}
          />
        </Section>

        <Section id="states" title="States & moods">
          <p>A state is what the person is doing; a mood is how they feel. They combine, and changes ease in smoothly.</p>
          <h3>States</h3>
          <div className="docs-tags">{STATES.map((s) => <code key={s}>{s}</code>)}</div>
          <h3>Moods</h3>
          <div className="docs-tags">{AVATAR_MOODS.map((m) => <code key={m}>{m}</code>)}</div>
          <p>
            Try every combination in the <a href={href('studio')}>Studio</a>.
          </p>
          <h3>Face controls</h3>
          <p>
            For expressions the moods don’t cover, set the face muscle by muscle with <code>expression</code>. Each control
            is 0 to 1 and adds to the state and mood, so <code>mood="happy"</code> with <code>{'{ eyeBlinkRight: 1 }'}</code> is
            a happy wink. The names are Apple ARKit’s blend shapes, a common animation standard,
            and left and right are the person’s own.
          </p>
          <CodeBlock
            file="Wink.tsx"
            code={`<PersonAvatar definition={getPerson('selam')!} mood="happy" expression={{ eyeBlinkRight: 1 }} />

// Change it every frame without re-rendering: pass a function.
<PersonAvatar definition={person} expression={() => currentExpression()} />`}
          />
          <div className="docs-tags">{FACE_CONTROLS.map((c) => <code key={c}>{c}</code>)}</div>
          <p>
            Check expressions from outside your code, such as JSON from a model, with <code>validateExpression</code>. In
            plain HTML, use the attribute: <code>{`<amsal-person preset="kai" expression='{"browInnerUp":0.6}'>`}</code>.
          </p>
        </Section>

        <Section id="contract" title="Person format">
          <p>A person is plain JSON. Wrap it in <code>definePerson(json)</code> to type it, and call <code>validatePerson</code> on definitions you didn't write: unknown fields are rejected.</p>
          <CodeBlock
            file="kai.json"
            code={`{
  "version": 1,
  "kind": "person",
  "id": "kai",
  "name": "Kai",
  "skin": "#e8b48f",
  "age": "adult",
  "hair": { "style": "spiky", "color": "#ff8a7a", "tips": "#3b6cf0" },
  "face": { "brows": "soft", "nose": "button", "mouth": "smile", "freckles": false },
  "outfit": { "style": "jacket", "color": "#2f5fd0", "accent": "#f4efe6" },
  "accessories": [{ "kind": "headphones", "color": "#3a3f4b" }]
}`}
          />
          <Table
            head={['Field', 'Values']}
            rows={[
              ['age', 'child, teen, adult, middle-aged, senior'],
              ['hair.style', HAIR_STYLES.join(', ')],
              ['face.eyeShape', EYE_SHAPES.join(', ')],
              ['face.brows', 'soft, thick, arched, none'],
              ['face.nose', NOSE_STYLES.join(', ')],
              ['face.lips', LIP_SHAPES.join(', ')],
              ['face.mouth', 'smile, soft, grin, open'],
              ['face.facialHair', 'none, stubble, mustache, beard'],
              ['face.moles / vitiligo / dimples', 'true or false'],
              ['face.makeup', '{ eyeliner, eyeshadow, lipstick, blush }: eyeliner true or false, the rest colors'],
              ['outfit.style', OUTFIT_STYLES.join(', ')],
              ['accessories[].kind', ACCESSORY_KINDS.join(', ')],
            ]}
          />
          <p>
            Every color is <code>#rgb</code> or <code>#rrggbb</code>. The full contract lives in{' '}
            <a href={`${REPO}/blob/main/docs/person-contract.md`} target="_blank" rel="noreferrer">docs/person-contract.md</a>, included in the package.
          </p>
        </Section>

        <Section id="performance" title="Lists & performance">
          <p>
            One live avatar costs very little. Dozens at once, in a directory or a chat list, add up on phones. For those, use{' '}
            <code>&lt;AvatarImage&gt;</code>: a still image (one picture to paint) that turns into the live avatar while it’s hovered or
            focused.
          </p>
          <CodeBlock
            file="Members.tsx"
            code={`import { AvatarImage } from 'amsal-avatars/react';

{members.map((m) => <AvatarImage key={m.id} definition={m.avatar} size={48} />)}

// Always live, never live, or live with extra options:
<AvatarImage definition={person} live="always" liveProps={{ followPointer: true }} />`}
          />
          <p>
            Live avatars under 80 px draw with less fine detail on their own, and animate at 30 frames a second under 128 px. To
            choose yourself, pass <code>detail: 'low'</code> to <code>renderPersonSvg</code>. Avatars off screen stop drawing.
          </p>
        </Section>

        <Section id="schema" title="JSON Schema">
          <p>
            The package ships a JSON Schema for person files, built from the same lists as <code>validatePerson</code>. Point your editor
            at it for autocomplete and errors as you type, or give it to a model so it writes valid people.
          </p>
          <CodeBlock
            file="kai.json"
            code={`{
  "$schema": "https://unpkg.com/amsal-avatars/schema/person.schema.json",
  "version": 1,
  "kind": "person",
  "id": "kai",
  "name": "Kai",
  …
}`}
          />
          <p>
            It’s also importable: <code>import schema from 'amsal-avatars/person.schema.json'</code>. Still run{' '}
            <code>validatePerson</code> on definitions you didn’t write: it checks rules a schema can’t, like one hat at a time.
          </p>
        </Section>

        <Section id="exports" title="Package exports">
          <Table
            head={['Import', 'For']}
            rows={[
              ['amsal-avatars', 'Core: renderPersonSvg, personFrame, definePerson, validatePerson. No DOM, runs anywhere.'],
              ['amsal-avatars/dom', 'mountPerson(element, options) for any web page or framework.'],
              ['amsal-avatars/react', '<PersonAvatar /> for React and Next.js.'],
              ['amsal-avatars/native', '<PersonAvatar /> and <TouchGazeArea> for React Native.'],
              ['amsal-avatars/element', 'The <amsal-person> web component.'],
              ['amsal-avatars/examples', 'The ready-made cast: people and getPerson(id).'],
              ['amsal-avatars/voice', 'createVoice(): play or speak audio and measure it for lip-sync.'],
              ['amsal-avatars/assistant', 'MOOD_INSTRUCTIONS, extractMood, assistantLook: AI conversations to avatar states.'],
              ['amsal-avatars/person.schema.json', 'A JSON Schema for person files, for editors and AI tools.'],
            ]}
          />
          <Callout>
            <code>amsal-avatars/examples</code> is separate so apps that bring their own people don't ship the cast.
          </Callout>
        </Section>

        <Section id="export-files" title="GIF, video & Lottie">
          <p>
            For places that can't run JavaScript, the studio's <strong>Export</strong> menu makes an animated <strong>GIF</strong> (email,
            chat, READMEs), a <strong>video</strong> (MP4 or WebM, for social posts and slides), a <strong>Lottie</strong> file (Flutter and native
            apps), and a still <strong>SVG</strong>.
          </p>
          <a className="btn btn-lime" href={href('studio')}>
            Open the Studio <Glyph name="arrow" size={16} />
          </a>
        </Section>

        <footer className="docs-end">
          <a href={`${REPO}/issues/new`} target="_blank" rel="noreferrer">
            <Glyph name="github" size={16} /> Something unclear? Open an issue
          </a>
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <Glyph name="up" size={16} /> Back to top
          </button>
        </footer>
      </article>
    </main>
  );
}

function Section({ id, title, kicker, children }: { id: string; title: string; kicker?: string; children: ReactNode }) {
  return (
    <section id={id} className="docs-section" aria-labelledby={`${id}-h`}>
      {kicker ? <p className="kicker">{kicker}</p> : null}
      {kicker ? (
        <h1 id={`${id}-h`}>{title}</h1>
      ) : (
        <h2 id={`${id}-h`}>
          <a className="docs-anchor" href={href('docs', id)} aria-label={`Link to ${title}`}>
            <Glyph name="hash" size={16} />
          </a>
          {title}
        </h2>
      )}
      {children}
    </section>
  );
}

function Callout({ children }: { children: ReactNode }) {
  return (
    <div className="callout">
      <Glyph name="spark" size={16} />
      <p>{children}</p>
    </div>
  );
}

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className={`table-wrap cols-${head.length}`} tabIndex={0}>
      <table>
        <thead>
          <tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]}>
              {r.map((c, i) => (
                <td key={i} data-label={head[i]}>
                  {i === 0 ? <code>{c}</code> : c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DocsNav({ active, shortcut, onPick }: { active: string; shortcut?: boolean; onPick?: () => void }) {
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const q = query.trim().toLowerCase();
  const matches = useMemo(
    () => (q ? SECTIONS.filter((s) => `${s.label} ${s.group} ${s.keys}`.toLowerCase().includes(q)) : SECTIONS),
    [q],
  );

  useEffect(() => {
    if (!shortcut) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== '/' || e.metaKey || e.ctrlKey || t.closest('input, textarea, [contenteditable]')) return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shortcut]);

  return (
    <nav className="docs-nav">
      <label className="docs-search">
        <Glyph name="search" size={16} />
        <input
          ref={input}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setQuery('');
            if (e.key === 'Enter' && matches[0]) {
              window.location.hash = matches[0].id;
              setQuery('');
              onPick?.();
            }
          }}
          placeholder="Search docs"
          aria-label="Search the documentation"
        />
        {shortcut && !query && <kbd aria-hidden="true">/</kbd>}
      </label>
      {matches.length === 0 && <p className="docs-empty">No section matches “{query}”.</p>}
      {GROUPS.map((g) => {
        const items = matches.filter((s) => s.group === g);
        if (!items.length) return null;
        return (
          <div key={g} className="docs-group">
            <h2>{g}</h2>
            <ul>
              {items.map((s) => (
                <li key={s.id}>
                  <a
                    href={href('docs', s.id)}
                    aria-current={active === s.id ? 'location' : undefined}
                    onClick={() => {
                      setQuery('');
                      onPick?.();
                    }}
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {!q && (
        <div className="docs-group docs-links">
          <h2>Resources</h2>
          <ul>
            <li><a href={href('studio')}><Glyph name="wand" size={15} /> Studio</a></li>
            <li><a href={REPO} target="_blank" rel="noreferrer"><Glyph name="github" size={15} /> GitHub</a></li>
            <li><a href={NPM} target="_blank" rel="noreferrer"><Glyph name="npm" size={15} /> npm</a></li>
          </ul>
        </div>
      )}
    </nav>
  );
}

function DocsSheet({ active, onClose }: { active: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div className="docs-sheet" role="dialog" aria-modal="true" aria-label="Documentation contents">
      <button type="button" className="docs-sheet-backdrop" aria-label="Close contents" onClick={onClose} />
      <div className="docs-sheet-panel">
        <div className="docs-sheet-head">
          <span className="docs-sheet-grip" aria-hidden="true" />
          <strong>Contents</strong>
          <button type="button" className="docs-sheet-close" onClick={onClose} aria-label="Close">
            <Glyph name="close" size={18} />
          </button>
        </div>
        <DocsNav active={active} onPick={onClose} />
      </div>
    </div>
  );
}
