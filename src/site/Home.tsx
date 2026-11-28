import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AVATAR_MOODS } from '../core/types';
import type { AvatarMood, AvatarState, PersonDefinition, PersonMaterial } from '../core';
import { asPortrait } from '../core';
import { personLink } from '../peopleShare';
import { people, getPerson } from '../examples';
import { PersonAvatar } from '../PersonAvatar';
import { AssistantDemo } from './AssistantDemo';
import { personImage } from './art';
import { usePageMotion } from './motion';
import { CodeBlock, Glyph, InstallCommand, Tabs, type GlyphName } from './parts';
import { href, studioLink } from './router';

const pick = (...ids: string[]) => ids.map((id) => getPerson(id)).filter((p): p is PersonDefinition => !!p);

/* ------------------------------------------------------------------ data */

/** The hero's three columns: who stands in them, and the colour behind each. */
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

const STATES: { value: AvatarState; label: string }[] = [
  { value: 'idle', label: 'Idle' },
  { value: 'thinking', label: 'Thinking' },
  { value: 'working', label: 'Working' },
  { value: 'speaking', label: 'Speaking' },
  { value: 'listening', label: 'Listening' },
  { value: 'reading', label: 'Reading' },
  { value: 'waiting', label: 'Waiting' },
  { value: 'blocked', label: 'Blocked' },
  { value: 'done', label: 'Done' },
  { value: 'surprised', label: 'Surprised' },
  { value: 'stretching', label: 'Stretching' },
  { value: 'sleeping', label: 'Sleeping' },
];

const FINISHES: { value: PersonMaterial; label: string; blurb: string }[] = [
  { value: 'flat', label: 'Flat', blurb: 'Smooth, soft-lit clay. The default, crisp at any size.' },
  { value: 'porcelain', label: 'Porcelain', blurb: 'Warm satin shading and a painted leaf motif.' },
  { value: 'paper', label: 'Cut Paper', blurb: 'Matte cutouts stacked in shallow relief.' },
];

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* ------------------------------------------------------------------ page */

export function Home({ section }: { section?: string }) {
  const root = useRef<HTMLElement>(null);
  usePageMotion(root);

  // `#/home/install` and friends scroll to their section.
  useEffect(() => {
    if (!section) return;
    const el = document.getElementById(section);
    if (el) el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }, [section]);

  return (
    <main ref={root} className="home" id="main" tabIndex={-1}>
      <Hero />
      <CastWall />
      <Playground />
      <AssistantDemo />
      <Finishes />
      <Features />
      <Install />
      <Cta />
    </main>
  );
}

/* ------------------------------------------------------------------ hero */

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
          Amsal is a library of animated, customizable avatars. They blink, follow the cursor,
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

function HeroColumns() {
  return (
    <div className="hero-art" aria-hidden="true">
      {HERO_COLUMNS.map((column, c) => {
        const cast = column.map(({ id, bg }) => ({ person: getPerson(id)!, bg })).filter((x) => x.person);
        return (
          <div key={c} className={`hero-col hero-col-${c}`}>
            {/* Two copies of the column, so the loop has no seam. */}
            <div className="hero-track">
              {[...cast, ...cast].map(({ person, bg }, i) => (
                <div key={i} className="hero-card" style={{ '--bg': bg } as CSSProperties}>
                  {i === 1 || i === cast.length + 1 ? (
                    <PersonAvatar definition={person} mood="excited" followPointer label="" />
                  ) : (
                    <img src={personImage(person, { mood: 'excited' })} alt="" loading={i > 3 ? 'lazy' : 'eager'} decoding="async" />
                  )}
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ cast wall */

function CastWall() {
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
                  {row.people.map((p) => (
                    <li key={p.id}>
                      <a className="cast-face" href={studioLink(p.id, row.material === 'flat' ? {} : { material: row.material })} tabIndex={copy === 1 ? -1 : undefined} aria-label={`Open ${p.name} in the studio`}>
                        <img src={personImage(p, { material: row.material, mood: 'excited' })} alt="" loading="lazy" decoding="async" width={128} height={128} />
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

/* ------------------------------------------------------------------ playground */

const PLAY_CAST = pick('dawit', 'hirut', 'bontu', 'tesfaye', 'senait', 'kai', 'almaz', 'kofi', 'ruby', 'nova');
const PLAY_PORTRAITS = PLAY_CAST.map(asPortrait);

function Playground() {
  const [selected, setSelected] = useState(0);
  const [shape, setShape] = useState<'classic' | 'portrait'>('portrait');
  const cast = shape === 'portrait' ? PLAY_PORTRAITS : PLAY_CAST;
  const who = cast[selected];
  const [state, setState] = useState<AvatarState>('idle');
  const [mood, setMood] = useState<AvatarMood>('excited');
  const [material, setMaterial] = useState<PersonMaterial>('flat');
  const extra = [state !== 'idle' && `state="${state}"`, mood !== 'neutral' && `mood="${mood}"`, material !== 'flat' && `material="${material}"`].filter(Boolean).join(' ');
  const castLookup = `getPerson('${who.id}')!`;
  const definition = shape === 'portrait' ? `asPortrait(${castLookup})` : castLookup;
  const code = `<PersonAvatar\n  definition={${definition}}\n  ${extra ? extra + '\n  ' : ''}followPointer\n/>`;
  const share = personLink('', who, { state, mood, material });

  return (
    <section className="section" id="playground" aria-labelledby="play-title">
      <div className="section-head" data-reveal>
        <p className="kicker" data-stagger>Playground</p>
        <h2 id="play-title" data-stagger>
          They're <span className="hl-text">alive</span>. Try it.
        </h2>
        <p className="section-sub" data-stagger>
          Move your cursor: they look at it. Change what they're doing and how they feel, and they ease from
          one to the next. It's the same component you install.
        </p>
      </div>
      <div className="play" data-reveal>
        <div className="play-stage" data-stagger>
          <div className="play-disc">
            <PersonAvatar definition={who} state={state} mood={mood} material={material} followPointer label={`${who.name}, ${state}, ${mood}`} />
          </div>
          <div className="play-badge">
            <span className="dot" /> {who.name} · {cap(state)} · {cap(mood)}
          </div>
        </div>
        <div className="play-panel" data-stagger>
          <div className="play-group">
            <h3>Person</h3>
            <div className="play-people" role="radiogroup" aria-label="Person">
              {cast.map((p, index) => (
                <button key={p.id} type="button" role="radio" aria-checked={who.id === p.id} aria-label={p.name} className="play-person" onClick={() => setSelected(index)}>
                  <img src={personImage(p, { crop: '14 4 72 72' })} alt="" width={44} height={44} />
                </button>
              ))}
            </div>
          </div>
          <div className="play-group">
            <h3>Face</h3>
            <Tabs label="Face" value={shape} options={[{ value: 'portrait', label: 'Portrait' }, { value: 'classic', label: 'Classic' }]} onChange={setShape} />
          </div>
          <div className="play-group">
            <h3>State</h3>
            <Chips label="State" value={state} options={STATES} onChange={setState} />
          </div>
          <div className="play-group">
            <h3>Mood</h3>
            <Chips label="Mood" value={mood} options={AVATAR_MOODS.map((m) => ({ value: m, label: cap(m) }))} onChange={setMood} />
          </div>
          <div className="play-group">
            <h3>Finish</h3>
            <Tabs label="Finish" value={material} options={FINISHES} onChange={setMaterial} />
          </div>
          <CodeBlock code={code} lang="tsx" compact />
          <a className="btn btn-lime" href={share}>
            Customize {who.name} in the studio <Glyph name="arrow" size={16} />
          </a>
        </div>
      </div>
    </section>
  );
}

function Chips<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="chips" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} className={o.value === value ? 'chip is-on' : 'chip'} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ finishes */

const FINISH_CAST = pick('selam', 'kai', 'tesfaye');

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

/* ------------------------------------------------------------------ features */

const FEATURES: { icon: GlyphName; title: string; body: string; wide?: boolean }[] = [
  { icon: 'eye', title: 'Eyes that follow', body: 'One prop and they track the mouse, pen or finger anywhere on the page.' },
  { icon: 'bolt', title: 'States for every moment', body: 'Thinking while your AI answers, working while it uploads, done when it ships.' },
  { icon: 'film', title: 'Export anywhere', body: 'SVG, animated GIF, MP4 or WebM video, and Lottie for Flutter, iOS and Android.' },
  { icon: 'globe', title: 'Server-rendered', body: 'Next.js sends a still SVG first, so the person shows before JavaScript loads.' },
  { icon: 'code', title: 'Typed, validated JSON', body: 'People are plain data. definePerson types them, validatePerson checks them.' },
  { icon: 'wand', title: 'Avatar from a name', body: 'Type a name and get a person, the same one every time.' },
];

function Features() {
  return (
    <section className="section" id="features" aria-labelledby="features-title">
      <div className="section-head" data-reveal>
        <p className="kicker" data-stagger>Why Amsal</p>
        <h2 id="features-title" data-stagger>
          Small package, <span className="hl-text">big personality</span>.
        </h2>
      </div>
      <ul className="features" data-reveal>
        {FEATURES.map((f) => (
          <li key={f.title} className="feature" data-stagger>
            <span className="feature-icon"><Glyph name={f.icon} size={20} /></span>
            <h3>{f.title}</h3>
            <p>{f.body}</p>
          </li>
        ))}
        <li className="feature feature-wear" data-stagger>
          <div>
            <h3>Traditional wear, included</h3>
            <p>Habesha kemis, netela, gabi, kuta and embroidered tunics sit beside hoodies and jackets.</p>
          </div>
          <div className="feature-wear-faces" aria-hidden="true">
            {pick('selam', 'abebe', 'tigist', 'tesfaye', 'almaz').map((p) => (
              <img key={p.id} src={personImage(p)} alt="" loading="lazy" width={72} height={72} />
            ))}
          </div>
        </li>
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ install */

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

/* ------------------------------------------------------------------ call to action */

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
          <p>Design a person in the studio and take them home as code, an image, a GIF or a video.</p>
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
