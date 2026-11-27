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
            code={`import { PersonAvatar } from 'amsal/react';
import { definePerson } from 'amsal';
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
            code={`import { PersonAvatar } from 'amsal/react';
import { getPerson } from 'amsal/examples';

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
            code={`import { PersonAvatar, TouchGazeArea } from 'amsal/native';
import { getPerson } from 'amsal/examples';

export default function App() {
  return (
    <TouchGazeArea style={{ flex: 1 }}>
      <PersonAvatar definition={getPerson('kai')!} state="thinking" followTouch size={120} />
    </TouchGazeArea>
  );
}`}
          />
          <Callout>The <code>fluffy</code> and <code>comic</code> finishes are web-only; phones draw them flat. Not on Expo? Run <code>npm install amsal react-native-svg</code>, then <code>pod install</code>.</Callout>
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
            code={`import { mountPerson } from 'amsal/dom';
import { getPerson } from 'amsal/examples';

const avatar = mountPerson(document.querySelector('#avatar')!, {
  definition: getPerson('nova')!,
  followPointer: true,
});

avatar.update({ state: 'done', mood: 'excited' });
// later: avatar.destroy();`}
          />
          <p>Need a plain image? <code>renderPersonSvg(definition, options)</code> from <code>amsal</code> returns an SVG string.</p>
        </Section>

        <Section id="options" title="Options">
          <p>Shared by <code>&lt;PersonAvatar /&gt;</code> and <code>mountPerson</code>. The React component also takes <code>size</code>, <code>className</code> and <code>style</code>.</p>
          <Table
            head={['Option', 'Type', 'Description']}
            rows={[
              ['definition', 'PersonDefinition', 'The person to draw. Required.'],
              ['state', 'AvatarState', 'What they are doing. Default idle.'],
              ['mood', 'AvatarMood', 'How they feel. Default neutral.'],
              ['material', "'flat' | 'fluffy' | 'comic'", 'The finish. Default flat.'],
              ['followPointer', 'boolean', 'Look at the mouse, pen or finger anywhere on the page.'],
              ['lookAt', '{ x, y } | null', 'A fixed look direction, -1 to 1 per axis. Wins over the pointer.'],
              ['holdGaze', 'boolean', 'Keep the current look as it is.'],
              ['yaw / pitch', 'number', 'Viewing angle in radians.'],
              ['reducedMotion', "boolean | 'system'", "Force reduced motion on or off. Default follows the system setting."],
              ['still', 'boolean', 'One fixed pose, no animation.'],
              ['label', 'string', 'Accessible name. Defaults to the person’s name; "" marks it decorative.'],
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
              ['amsal', 'Core: renderPersonSvg, personFrame, definePerson, validatePerson. No DOM, runs anywhere.'],
              ['amsal/dom', 'mountPerson(element, options) for any web page or framework.'],
              ['amsal/react', '<PersonAvatar /> for React and Next.js.'],
              ['amsal/native', '<PersonAvatar /> and <TouchGazeArea> for React Native.'],
              ['amsal/element', 'The <amsal-person> web component.'],
              ['amsal/examples', 'The ready-made cast: people and getPerson(id).'],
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
  const cmd = { npm: 'npm install amsal', pnpm: 'pnpm add amsal', yarn: 'yarn add amsal', bun: 'bun add amsal' }[m];
  return (
    <div className="docs-install">
      <Tabs label="Package manager" value={m} options={(['npm', 'pnpm', 'yarn', 'bun'] as const).map((v) => ({ value: v, label: v }))} onChange={setM} />
      <Command command={cmd} />
    </div>
  );
}
