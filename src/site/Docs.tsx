import { useEffect, useState, type ReactNode } from 'react';
import { AVATAR_MOODS } from '../core/types';
import { HAIR_STYLES, OUTFIT_STYLES, ACCESSORY_KINDS } from '../core';
import { CodeBlock, Command, Glyph, REPO, Tabs } from './parts';
import { href } from './router';

const SECTIONS: { id: string; label: string; group: string }[] = [
  { id: 'intro', label: 'Introduction', group: 'Getting started' },
  { id: 'install', label: 'Installation', group: 'Getting started' },
  { id: 'react', label: 'React', group: 'Frameworks' },
  { id: 'next', label: 'Next.js', group: 'Frameworks' },
  { id: 'native', label: 'React Native', group: 'Frameworks' },
  { id: 'html', label: 'HTML & web component', group: 'Frameworks' },
  { id: 'dom', label: 'Vanilla JS', group: 'Frameworks' },
  { id: 'assistant', label: 'AI assistant', group: 'AI' },
  { id: 'voice', label: 'Voice & lip-sync', group: 'AI' },
  { id: 'options', label: 'Options', group: 'Reference' },
  { id: 'states', label: 'States & moods', group: 'Reference' },
  { id: 'contract', label: 'Person format', group: 'Reference' },
  { id: 'exports', label: 'Package exports', group: 'Reference' },
  { id: 'export-files', label: 'GIF, video & Lottie', group: 'Reference' },
];

const STATES = ['idle', 'thinking', 'working', 'waiting', 'blocked', 'done', 'listening', 'reading', 'speaking', 'surprised', 'stretching', 'sleeping'];

export function Docs({ section }: { section?: string }) {
  const [active, setActive] = useState(section ?? 'intro');

  useEffect(() => {
    const el = section ? document.getElementById(section) : null;
    if (el) el.scrollIntoView({ block: 'start' });
    else window.scrollTo(0, 0);
  }, [section]);

  // Scroll spy: the section nearest the top of the viewport is the current one.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-80px 0px -65% 0px' },
    );
    for (const s of SECTIONS) {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  const groups = [...new Set(SECTIONS.map((s) => s.group))];

  return (
    <main className="docs" id="main" tabIndex={-1}>
      <aside className="docs-side" aria-label="Documentation">
        {groups.map((g) => (
          <div key={g} className="docs-group">
            <h2>{g}</h2>
            {SECTIONS.filter((s) => s.group === g).map((s) => (
              <a key={s.id} href={href('docs', s.id)} aria-current={active === s.id ? 'location' : undefined}>
                {s.label}
              </a>
            ))}
          </div>
        ))}
      </aside>

      <article className="docs-body">
        <Section id="intro" kicker="Documentation" title="Amsal">
          <p className="docs-lede">
            Amsal draws animated, customizable people as SVG. A person is a small JSON definition: skin, hair,
            face, outfit and accessories. The runtime adds the rest: shading, blinking, gaze, expressions, and
            states like <code>thinking</code> or <code>done</code>.
          </p>
          <div className="docs-cards">
            <a href={href('studio')} className="docs-card">
              <Glyph name="wand" />
              <strong>Design in the Studio</strong>
              <span>Build a person visually and copy the code.</span>
            </a>
            <a href={href('docs', 'install')} className="docs-card">
              <Glyph name="bolt" />
              <strong>Quick start</strong>
              <span>Install and render a person in a minute.</span>
            </a>
            <a href={REPO} target="_blank" rel="noreferrer" className="docs-card">
              <Glyph name="github" />
              <strong>Source on GitHub</strong>
              <span>MIT licensed. Issues and pull requests welcome.</span>
            </a>
          </div>
        </Section>

        <Section id="install" title="Installation">
          <p>Install the package with your package manager. React, React Native and react-native-svg are optional peer dependencies: install only what your app uses.</p>
          <InstallTabs />
          <Callout>
            The core (<code>amsal</code>) has no dependencies and no DOM requirement, so you can render SVG strings on a server, in a worker or at build time.
          </Callout>
        </Section>

        <Section id="react" title="React">
          <p><code>&lt;PersonAvatar /&gt;</code> mounts a live, animated person. Use a ready-made one from <code>amsal/examples</code>, or a definition from the studio.</p>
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
            <code>amsal/react</code> is marked <code>'use client'</code>, so you can use it straight from server components.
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
          <Command command="npx expo install amsal react-native-svg" />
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
            code={`<script type="module" src="https://unpkg.com/amsal/lib/element.js"></script>

<!-- One of the cast -->
<amsal-person preset="dawit" state="working" mood="happy" follow-pointer style="width: 160px"></amsal-person>

<!-- Your own, from a JSON file -->
<amsal-person src="/avatars/kai.json"></amsal-person>`}
          />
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
          <p>Need a plain image? <code>renderPersonSvg(definition, options)</code> from <code>amsal</code> returns an SVG string.</p>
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
              ['speak', "'browser' (default with a voice), false, or (text, signal) => Promise<Blob | string> for your own text-to-speech."],
              ['defaultMood', 'The mood before the model picks one. Default neutral.'],
              ['doneFor', 'Show the done celebration for this long after each reply, ms. Default 0 (off): good for task-style assistants.'],
            ]}
          />
          <p>
            Not using React? <code>amsal/assistant</code> has the same logic as plain functions: <code>assistantLook</code>,{' '}
            <code>extractMood</code> and <code>speakable</code>. A complete Next.js app is in{' '}
            <a href={`${REPO}/tree/main/examples/ai-assistant`} target="_blank" rel="noreferrer">examples/ai-assistant</a>.
          </p>
        </Section>

        <Section id="voice" title="Voice & lip-sync">
          <p>
            A Voice plays speech and measures how loud it is, so the mouth follows the real sound. Pass its <code>level</code> function as
            the avatar's <code>speech</code>: it's read on every frame, with no re-renders.
          </p>
          <CodeBlock
            file="voice.ts"
            code={`import { createVoice } from 'amsal-avatars/voice';
import { mountPerson } from 'amsal-avatars/dom';

const voice = createVoice();
const avatar = mountPerson(el, { definition, state: 'speaking', speech: voice.level });

await voice.say('Hello!');                       // the browser's built-in voice
await voice.play(await (await fetch('/api/tts', { method: 'POST', body: text })).blob()); // any TTS service
const detach = voice.attachStream(remoteStream); // a live call, e.g. a realtime voice API`}
          />
          <Callout>
            Text-to-speech audio is measured exactly. The browser's built-in voice can't be measured, so <code>say</code> moves the mouth in a
            talking rhythm instead. Browsers only play sound after the user has interacted with the page, so start speaking from a click or a
            reply to one.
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
            Try every combination in the <a href={href('home', 'playground')}>playground</a>.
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
              ['face.brows', 'soft, thick, arched, none'],
              ['face.nose', 'button, round, long'],
              ['face.mouth', 'smile, soft, grin, open'],
              ['face.facialHair', 'none, stubble, mustache, beard'],
              ['outfit.style', OUTFIT_STYLES.join(', ')],
              ['accessories[].kind', ACCESSORY_KINDS.join(', ')],
            ]}
          />
          <p>
            Every color is <code>#rgb</code> or <code>#rrggbb</code>. The full contract lives in{' '}
            <a href={`${REPO}/blob/main/docs/person-contract.md`} target="_blank" rel="noreferrer">docs/person-contract.md</a>.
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
            ]}
          />
          <Callout>
            <code>amsal/examples</code> is separate so apps that bring their own people don't ship the cast.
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
      </article>
    </main>
  );
}

function Section({ id, title, kicker, children }: { id: string; title: string; kicker?: string; children: ReactNode }) {
  return (
    <section id={id} className="docs-section" aria-labelledby={`${id}-h`}>
      {kicker ? <p className="kicker">{kicker}</p> : null}
      {kicker ? <h1 id={`${id}-h`}>{title}</h1> : <h2 id={`${id}-h`}>{title}</h2>}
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
    <div className="table-wrap" tabIndex={0}>
      <table>
        <thead>
          <tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]}>
              {r.map((c, i) => <td key={i}>{i === 0 ? <code>{c}</code> : c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function InstallTabs() {
  const [m, setM] = useState<'npm' | 'pnpm' | 'yarn' | 'bun'>('npm');
  const cmd = { npm: 'npm install amsal-avatars', pnpm: 'pnpm add amsal-avatars', yarn: 'yarn add amsal-avatars', bun: 'bun add amsal-avatars' }[m];
  return (
    <div className="docs-install">
      <Tabs label="Package manager" value={m} options={(['npm', 'pnpm', 'yarn', 'bun'] as const).map((v) => ({ value: v, label: v }))} onChange={setM} />
      <Command command={cmd} />
    </div>
  );
}
