'use client';

import { memo, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { renderPersonSvg, type AvatarMood, type AvatarState, type PersonDefinition, type PersonMaterial } from '../core';
import { people, getPerson } from '../examples';
import { PersonAvatar } from '../PersonAvatar';
import { AssistantDemo } from './AssistantDemo';
import { pickAssistant } from './assistantPick';
import { scrollToCenter } from './smooth';
import { personImage } from './art';
import { usePageMotion } from './motion';
import { CodeBlock, Glyph, InstallCommand, Tabs } from './parts';
import { href, studioLink } from './router';

const pick = (...ids: string[]) => ids.map((id) => getPerson(id)).filter((p): p is PersonDefinition => !!p);

const HERO_COLUMNS: { id: string; bg: string }[][] = [
  [
    { id: 'kofi', bg: '#f08a2c' },
    { id: 'almaz', bg: '#8e8e93' },
    { id: 'kai', bg: '#c9452f' },
    { id: 'selam', bg: '#2f6b52' },
    { id: 'rex', bg: '#6d5bd0' },
  ],
  [
    { id: 'dawit', bg: '#3b7a4c' },
    { id: 'ruby', bg: '#d8ff3e' },
    { id: 'tesfaye', bg: '#f2c230' },
    { id: 'zara', bg: '#2a5ea8' },
    { id: 'biniam', bg: '#d65a8c' },
  ],
  [
    { id: 'nova', bg: '#e9e4d8' },
    { id: 'kidist', bg: '#f2c230' },
    { id: 'marcus', bg: '#5a5a60' },
    { id: 'liya', bg: '#ef7a50' },
    { id: 'theo', bg: '#3aa6a0' },
  ],
];

const FINISHES: { value: PersonMaterial; label: string; blurb: string }[] = [
  { value: 'flat', label: 'Flat', blurb: 'Smooth, soft-lit clay. The default, crisp at any size.' },
  { value: 'porcelain', label: 'Porcelain', blurb: 'Warm satin shading and a painted leaf motif.' },
  { value: 'paper', label: 'Cut Paper', blurb: 'Matte cutouts stacked in shallow relief.' },
];

export function Home() {
  const root = useRef<HTMLElement>(null);
  usePageMotion(root);

  return (
    <main ref={root} className="home" id="main" tabIndex={-1}>
      <Hero />
      <CastWall />
      <AssistantDemo />
      <Finishes />
      <Features />
      <Install />
      <Cta />
    </main>
  );
}

function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-copy">
        <a className="eyebrow" href={href('docs')} data-intro="0">
          <span className="eyebrow-tag">New</span> React Native, Lottie &amp; video export
          <Glyph name="arrow" size={14} />
        </a>
        <h1 id="hero-title" data-intro="1">
          Give your product a cast of living{' '}
          <span className="hl">
            people
            <svg className="squiggle" viewBox="0 0 220 24" preserveAspectRatio="none" aria-hidden="true">
              <path d="M4 17C38 9 70 6 104 9c22 2 30 8 52 7 20-1 38-8 60-10" />
            </svg>
          </span>
        </h1>
        <p className="lede" data-intro="2">
          Amsal is an open-source library of animated, customizable avatars. They blink, follow the cursor,
          think, talk and celebrate. Pick one of 48, make your own, and ship it to the web, React, Next.js
          or React&nbsp;Native in one line.
        </p>
        <div className="hero-actions" data-intro="3">
          <a className="btn btn-lime btn-lg" href={href('studio')}>
            Create an avatar <Glyph name="arrow" size={17} />
          </a>
          <a className="btn btn-ghost btn-lg" href={href('home', 'install')}>
            Install <Glyph name="play" size={14} />
          </a>
        </div>
        <ul className="hero-points" data-intro="4">
          <li>
            <span className="hero-point-icon"><Glyph name="spark" /></span>
            <strong>48 ready-made people</strong>
            <small>Every age, skin tone and style.</small>
          </li>
          <li>
            <span className="hero-point-icon"><Glyph name="bolt" /></span>
            <strong>12 states, 14 moods</strong>
            <small>Thinking, speaking, done and more.</small>
          </li>
          <li>
            <span className="hero-point-icon"><Glyph name="layers" /></span>
            <strong>Every platform</strong>
            <small>React, Next.js, Native and HTML.</small>
          </li>
        </ul>
      </div>
      <HeroColumns />
    </section>
  );
}

const HERO_LOOKS: { mood: AvatarMood; state?: AvatarState }[] = [
  { mood: 'happy' }, { mood: 'curious', state: 'thinking' }, { mood: 'angry' }, { mood: 'calm', state: 'sleeping' }, { mood: 'proud' },
  { mood: 'surprised' }, { mood: 'happy', state: 'done' }, { mood: 'shy' }, { mood: 'worried' }, { mood: 'excited', state: 'speaking' },
  { mood: 'sad' }, { mood: 'curious', state: 'listening' }, { mood: 'loving' }, { mood: 'confused' }, { mood: 'scared' },
];

const CAST_ROW_LOOKS: { mood: AvatarMood; state?: AvatarState }[][] = [
  [{ mood: 'happy', state: 'done' }, { mood: 'happy' }, { mood: 'sad' }, { mood: 'angry' }, { mood: 'curious', state: 'thinking' }, { mood: 'shy' },
    { mood: 'surprised' }, { mood: 'loving' }, { mood: 'curious', state: 'reading' }, { mood: 'worried' }, { mood: 'proud' }, { mood: 'confused' },
    { mood: 'excited' }, { mood: 'scared' }, { mood: 'calm' }, { mood: 'curious' }],
  [{ mood: 'calm', state: 'sleeping' }, { mood: 'proud' }, { mood: 'worried' }, { mood: 'excited' }, { mood: 'excited', state: 'speaking' }, { mood: 'sad' },
    { mood: 'happy' }, { mood: 'confused' }, { mood: 'neutral', state: 'working' }, { mood: 'shy' }, { mood: 'angry' }, { mood: 'loving' },
    { mood: 'surprised' }, { mood: 'curious' }, { mood: 'scared' }, { mood: 'calm' }],
  [{ mood: 'curious', state: 'listening' }, { mood: 'loving' }, { mood: 'scared' }, { mood: 'happy' }, { mood: 'happy', state: 'stretching' }, { mood: 'confused' },
    { mood: 'angry' }, { mood: 'excited' }, { mood: 'worried', state: 'blocked' }, { mood: 'calm' }, { mood: 'sad' }, { mood: 'surprised' },
    { mood: 'proud' }, { mood: 'shy' }, { mood: 'curious' }, { mood: 'worried' }],
];

function useSwappedLooks(count: number, everyMs: number) {
  const [order, setOrder] = useState(() => Array.from({ length: count }, (_, i) => i));
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setOrder((prev) => {
        const next = prev.slice();
        const a = Math.floor(Math.random() * count);
        const b = (a + 1 + Math.floor(Math.random() * (count - 1))) % count;
        [next[a], next[b]] = [next[b], next[a]];
        return next;
      });
    }, everyMs);
    return () => window.clearInterval(timer);
  }, [count, everyMs]);
  return order;
}

type Look = { mood: AvatarMood; state?: AvatarState };

const stills = new Map<string, string>();

function stillUrl(person: PersonDefinition, material: PersonMaterial, look: Look): string {
  const key = `${person.id}|${material}|${look.mood}|${look.state ?? 'idle'}`;
  let url = stills.get(key);
  if (!url) {
    const svg = renderPersonSvg(person, { material, mood: look.mood, state: look.state ?? 'idle', size: 256, time: 0, reducedMotion: true, idPrefix: 'r-' });
    url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    stills.set(key, url);
  }
  return url;
}

type IdleWindow = Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };

function onIdle(cb: () => void): () => void {
  const w = window as IdleWindow;
  if (w.requestIdleCallback) {
    const id = w.requestIdleCallback(cb, { timeout: 1500 });
    return () => w.cancelIdleCallback?.(id);
  }
  const id = window.setTimeout(cb, 60);
  return () => window.clearTimeout(id);
}

const watchers = new Map<Element, (on: boolean) => void>();
let sharedObserver: IntersectionObserver | null = null;

function watch(el: Element, cb: (on: boolean) => void): () => void {
  if (typeof IntersectionObserver === 'undefined') return () => {};
  sharedObserver ??= new IntersectionObserver(
    (entries) => entries.forEach((e) => watchers.get(e.target)?.(e.isIntersecting)),
    { rootMargin: '120px' },
  );
  watchers.set(el, cb);
  sharedObserver.observe(el);
  return () => {
    watchers.delete(el);
    sharedObserver?.unobserve(el);
  };
}

function useOnScreen<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => (ref.current ? watch(ref.current, setSeen) : undefined), []);
  return [ref, seen] as const;
}

const RotatingStill = memo(function RotatingStill({ person, material = 'flat', look, eager, size }: { person: PersonDefinition; material?: PersonMaterial; look: Look; eager?: boolean; size?: number }) {
  const [ref, onScreen] = useOnScreen<HTMLImageElement>();
  const shown = useRef(look);
  const [src, setSrc] = useState(() => personImage(person, { material, ...look }));
  useEffect(() => {
    if (!onScreen || shown.current === look) return;
    return onIdle(() => {
      shown.current = look;
      setSrc(stillUrl(person, material, look));
    });
  }, [person, material, look, onScreen]);
  return <img ref={ref} src={src} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" width={size} height={size} />;
});

const HeroCard = memo(function HeroCard({ person, look, live, eager }: { person: PersonDefinition; look: Look; live: boolean; eager: boolean }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!live) return;
    return onIdle(() => setReady(true));
  }, [live]);
  return live && ready ? (
    <PersonAvatar definition={person} mood={look.mood} state={look.state ?? 'idle'} followPointer label="" />
  ) : (
    <RotatingStill person={person} look={look} eager={eager} />
  );
});

function CastFace({ person, material, look }: { person: PersonDefinition; material: PersonMaterial; look: Look }) {
  return <RotatingStill person={person} material={material} look={look} size={128} />;
}

function HeroColumns() {
  const order = useSwappedLooks(HERO_LOOKS.length, 1500);
  return (
    <div className="hero-art" role="group" aria-label="Pick someone to talk to in the AI demo">
      {HERO_COLUMNS.map((column, c) => {
        const cast = column.map(({ id, bg }) => ({ person: getPerson(id)!, bg })).filter((x) => x.person);
        return (
          <div key={c} className={`hero-col hero-col-${c}`}>
            <div className="hero-track">
              {[...cast, ...cast].map(({ person, bg }, i) => (
                <button
                  key={i}
                  type="button"
                  className="hero-card"
                  style={{ '--bg': bg } as CSSProperties}
                  aria-hidden={i >= cast.length ? true : undefined}
                  tabIndex={i >= cast.length ? -1 : undefined}
                  aria-label={`Talk to ${person.name} in the AI demo`}
                  onClick={() => {
                    pickAssistant(person.id);
                    scrollToCenter('talk');
                  }}
                >
                  <HeroCard person={person} look={HERO_LOOKS[order[(c * 5 + (i % cast.length)) % HERO_LOOKS.length]]} live={i === 1 || i === cast.length + 1} eager={i <= 3} />
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CastWall() {
  const orders = [useSwappedLooks(16, 4000), useSwappedLooks(16, 4300), useSwappedLooks(16, 4600)];
  const rows = useMemo(() => {
    const third = Math.ceil(people.length / 3);
    return [
      { people: people.slice(0, third), material: 'flat' as const, tone: 'plum', label: 'Flat' },
      { people: people.slice(third, third * 2), material: 'paper' as const, tone: 'ocean', label: 'Cut Paper' },
      { people: people.slice(third * 2), material: 'porcelain' as const, tone: 'forest', label: 'Porcelain' },
    ];
  }, []);
  return (
    <section className="section" id="cast" aria-labelledby="cast-title">
      <div className="section-head" data-reveal>
        <p className="kicker" data-stagger>The cast</p>
        <h2 id="cast-title" data-stagger>
          {people.length} people, ready to <span className="hl-text">drop in</span>.
        </h2>
        <p className="section-sub" data-stagger>
          Every one is built from parts you can change, and every one comes in three finishes. Click
          anyone to open them in the studio.
        </p>
      </div>
      <div className="cast-wall" data-reveal>
        {rows.map((row, r) => (
          <div key={row.tone} className={`cast-row tone-${row.tone}${r % 2 ? ' is-reverse' : ''}`}>
            <span className="cast-row-label">{row.label}</span>
            <div className="cast-track">
              {[0, 1].map((copy) => (
                <ul key={copy} className="cast-list" aria-hidden={copy === 1 ? true : undefined}>
                  {row.people.map((p, j) => (
                    <li key={p.id}>
                      <a className="cast-face" href={studioLink(p.id, row.material === 'flat' ? {} : { material: row.material })} tabIndex={copy === 1 ? -1 : undefined} aria-label={`Open ${p.name} in the studio`}>
                        <CastFace person={p} material={row.material} look={CAST_ROW_LOOKS[r % 3][orders[r % 3][j % 16]]} />
                        <span className="cast-name">{p.name}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

const FINISH_CAST = [dressed('almaz', 'zuria', '#f4efe3', '#2f8f5a'), dressed('dawit', 'kaba', '#5c1f33'), dressed('tesfaye', 'jano', '#f4efe3')];

function Finishes() {
  return (
    <section className="section" id="styles" aria-labelledby="styles-title">
      <div className="section-head" data-reveal>
        <p className="kicker" data-stagger>Three finishes</p>
        <h2 id="styles-title" data-stagger>
          One person, <span className="hl-text">three styles</span>.
        </h2>
        <p className="section-sub" data-stagger>A finish is one prop. Switch it any time; the person stays the same.</p>
      </div>
      <div className="finishes" data-reveal>
        {FINISHES.map((f, i) => (
          <article key={f.value} className={`finish finish-${f.value}`} data-stagger>
            <div className="finish-art">
              <PersonAvatar definition={FINISH_CAST[i]} material={f.value} mood="excited" followPointer label={`${FINISH_CAST[i].name}, ${f.label.toLowerCase()} finish`} />
            </div>
            <div className="finish-copy">
              <h3>{f.label}</h3>
              <p>{f.blurb}</p>
              <code>material="{f.value}"</code>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function dressed(id: string, style: PersonDefinition['outfit']['style'], color?: string, accent?: string): PersonDefinition {
  const p = getPerson(id)!;
  return { ...p, outfit: { style, color: color ?? p.outfit.color, ...(accent ? { accent } : {}) } };
}

const WEAR = [
  { label: 'Habesha kemis', person: dressed('selam', 'habesha-kemis', '#f4efe3') },
  { label: 'Netela', person: dressed('almaz', 'netela', '#efe8d8') },
  { label: 'Jano', person: dressed('abebe', 'jano', '#f4efe3') },
  { label: 'Kaba', person: dressed('tesfaye', 'kaba', '#5c1f33') },
  { label: 'Zuria', person: dressed('tigist', 'zuria', '#f4efe3', '#2f6fae') },
];
const STATE_SHOTS = [
  { label: 'thinking', person: getPerson('kofi')!, state: 'thinking' as const },
  { label: 'speaking', person: getPerson('selam')!, state: 'speaking' as const },
  { label: 'done', person: getPerson('nova')!, state: 'done' as const },
  { label: 'sleeping', person: getPerson('dawit')!, state: 'sleeping' as const },
];
const FOLLOWER = getPerson('hirut')!;

function Features() {
  return (
    <section className="section" id="features" aria-labelledby="features-title">
      <div className="section-head" data-reveal>
        <p className="kicker" data-stagger>Why Amsal</p>
        <h2 id="features-title" data-stagger>
          Small package, <span className="hl-text">big personality</span>.
        </h2>
      </div>
      <div className="bento" data-reveal>
        <article className="bento-card bento-eyes" data-stagger>
          <div className="bento-text">
            <h3>Eyes that follow</h3>
            <p>One prop, and they track the mouse, pen or finger anywhere on the page. Try it: move your cursor.</p>
            <code className="bento-code">&lt;PersonAvatar followPointer /&gt;</code>
          </div>
          <div className="bento-follow">
            <PersonAvatar definition={FOLLOWER} mood="excited" followPointer label="Hirut, watching your cursor" />
          </div>
        </article>

        <article className="bento-card bento-states" data-stagger>
          <div className="bento-shots">
            {STATE_SHOTS.map((s) => (
              <figure key={s.label}>
                <img src={personImage(s.person, { state: s.state, mood: 'neutral' })} alt="" loading="lazy" width={72} height={72} />
                <figcaption>{s.label}</figcaption>
              </figure>
            ))}
          </div>
          <h3>States for every moment</h3>
          <p>Thinking while your AI answers, speaking while it replies, done when the job ships.</p>
        </article>

        <article className="bento-card" data-stagger>
          <div className="bento-files" aria-hidden="true">
            {['.svg', '.gif', '.mp4', '.webm', '.json'].map((ext) => <span key={ext}>{ext}</span>)}
          </div>
          <h3>Export anywhere</h3>
          <p>An SVG, an animated GIF, MP4 or WebM video, or Lottie for Flutter and native apps.</p>
        </article>

        <article className="bento-card" data-stagger>
          <pre className="bento-json" aria-hidden="true">{`{ "name": "Selam",
  "skin": "#8d5a3b",
  "hair": { "style": "shuruba" },
  "outfit": { "style": "zuria" } }`}</pre>
          <h3>People are data</h3>
          <p>A person is a small JSON file: typed by definePerson, checked by validatePerson, autocompleted by the schema.</p>
        </article>

        <article className="bento-card" data-stagger>
          <pre className="bento-json" aria-hidden="true">{`// app/page.tsx
<PersonAvatar definition={selam} />`}</pre>
          <h3>Ready before JavaScript</h3>
          <p>Next.js sends a still SVG first, so the person is on screen before the page hydrates.</p>
        </article>

        <article className="bento-card bento-wear" data-stagger>
          <div className="bento-text">
            <h3>Ethiopian dress, built in</h3>
            <p>Habesha kemis, netela, jano, kaba and zuria, with their woven tibeb borders, beside hoodies and jackets.</p>
          </div>
          <div className="bento-wear-row">
            {WEAR.map((w) => (
              <figure key={w.label}>
                <img src={personImage(w.person)} alt="" loading="lazy" width={96} height={96} />
                <figcaption>{w.label}</figcaption>
              </figure>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}

type Target = 'react' | 'next' | 'native' | 'html';

const TARGET_CODE: Record<Target, { file: string; code: string }> = {
  react: {
    file: 'Greeter.tsx',
    code: `import { PersonAvatar } from 'amsal-avatars/react';
import { getPerson } from 'amsal-avatars/examples';

export function Greeter() {
  return (
    <PersonAvatar
      definition={getPerson('dawit')!}
      state="speaking"
      mood="happy"
      followPointer
      size={160}
    />
  );
}`,
  },
  next: {
    file: 'app/page.tsx',
    code: `// amsal/react is 'use client' and renders a still SVG on the server.
import { PersonAvatar } from 'amsal-avatars/react';
import { getPerson } from 'amsal-avatars/examples';

export default function Page() {
  return <PersonAvatar definition={getPerson('selam')!} state="working" followPointer size={200} />;
}`,
  },
  native: {
    file: 'App.tsx',
    code: `// npx expo install amsal-avatars react-native-svg
import { PersonAvatar } from 'amsal-avatars/native';
import { getPerson } from 'amsal-avatars/examples';

export default function App() {
  return <PersonAvatar definition={getPerson('kai')!} state="thinking" size={120} />;
}`,
  },
  html: {
    file: 'index.html',
    code: `<script type="module" src="https://unpkg.com/amsal-avatars/lib/element.js"></script>

<amsal-person preset="dawit" state="working" mood="happy"
  follow-pointer style="width: 160px"></amsal-person>`,
  },
};

function Install() {
  const [target, setTarget] = useState<Target>('react');
  return (
    <section className="section" id="install" aria-labelledby="install-title">
      <div className="install" data-reveal>
        <div className="install-copy" data-stagger>
          <p className="kicker">Installation</p>
          <h2 id="install-title">
            Up and running in <span className="hl-text">one line</span>.
          </h2>
          <p className="section-sub">
            No canvas, no WebGL, no assets to host. Just SVG, a tiny animation loop, and optional peer
            dependencies for React and React Native.
          </p>
          <InstallCommand />
          <ol className="steps">
            <li><span>1</span> Install the package.</li>
            <li><span>2</span> Pick a person, or design one in the studio.</li>
            <li><span>3</span> Drop in <code>&lt;PersonAvatar /&gt;</code>.</li>
          </ol>
          <a className="text-link" href={href('docs')}>
            Read the full docs <Glyph name="arrow" size={15} />
          </a>
        </div>
        <div className="install-code" data-stagger>
          <Tabs
            label="Framework"
            value={target}
            options={[
              { value: 'react', label: 'React' },
              { value: 'next', label: 'Next.js' },
              { value: 'native', label: 'React Native' },
              { value: 'html', label: 'HTML' },
            ]}
            onChange={setTarget}
          />
          <CodeBlock key={target} file={TARGET_CODE[target].file} code={TARGET_CODE[target].code} />
        </div>
      </div>
    </section>
  );
}

function Cta() {
  const faces = pick('bontu', 'leo', 'hana', 'abdi', 'ivy', 'gus');
  return (
    <section className="section" aria-labelledby="cta-title">
      <div className="cta" data-reveal>
        <div className="cta-faces cta-faces-left" aria-hidden="true">
          {faces.slice(0, 3).map((p) => <img key={p.id} src={personImage(p, { mood: 'excited' })} alt="" loading="lazy" />)}
        </div>
        <div className="cta-copy" data-stagger>
          <h2 id="cta-title">Make someone today.</h2>
          <p>Design a person in the studio and take them home as code, an image, a GIF or a video. Free and open source.</p>
          <div className="hero-actions">
            <a className="btn btn-dark btn-lg" href={href('studio')}>
              Open the Studio <Glyph name="arrow" size={17} />
            </a>
            <a className="btn btn-outline-dark btn-lg" href={href('docs')}>
              Documentation
            </a>
          </div>
        </div>
        <div className="cta-faces cta-faces-right" aria-hidden="true">
          {faces.slice(3).map((p) => <img key={p.id} src={personImage(p, { mood: 'excited' })} alt="" loading="lazy" />)}
        </div>
      </div>
    </section>
  );
}
