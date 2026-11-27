import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import {
  ACCESSORY_COLORS,
  AGES,
  AUDIO_ACCESSORIES,
  FACE_COVERINGS,
  BROW_STYLES,
  FACIAL_HAIR,
  HAIR_STYLES,
  MOUTH_STYLES,
  NOSE_STYLES,
  OUTFIT_STYLES,
  PERSON_MATERIALS,
  renderPersonSvg,
  validatePerson,
  type AccessoryKind,
  type AvatarMood,
  type AvatarState,
  type HairStyle,
  type OutfitStyle,
  type PersonDefinition,
  type PersonMaterial,
} from './core';
import { AVATAR_MOODS } from './core/types';
import { people } from './examples';
import { PersonAvatar } from './PersonAvatar';
import { personLink, readPersonShare } from './peopleShare';
import { copyText, downloadBlob, downloadText } from './studio/files';
import { clipSeconds, exportGif, exportLottie, exportVideo, videoFormat } from './studio/animatedExport';
import { useFlash, useStoredState } from './studio/hooks';
import { CLOTH, HAIR_COLORS, SKINS } from './studio/look';
import { assignedAvatar } from './avatarAssignments';
import { Face, RadioGroup } from './studio/pickers';
import { MenuButton, type Choice } from './studio/ui';
import { snippet, type Look, type SnippetTarget } from './studio/snippets';
import './studio.css';

/* What people can be made of, as the page offers it. */

const HATS: AccessoryKind[] = ['beanie', 'cap'];
const GLASSES: AccessoryKind[] = ['glasses-round', 'glasses-square', 'sunglasses'];
const TRADITIONAL: OutfitStyle[] = ['habesha-kemis', 'netela', 'embroidered-tunic', 'kuta', 'gabi'];

const STATES: Choice<AvatarState>[] = [
  { value: 'idle', label: 'Idle', hint: 'Calm, blinking and looking around' },
  { value: 'thinking', label: 'Thinking', hint: 'Looks up, a typing bubble' },
  { value: 'working', label: 'Working', hint: 'Busy; now and then a halo of ribbons' },
  { value: 'waiting', label: 'Waiting', hint: 'Eyes narrow, the smile flattens' },
  { value: 'blocked', label: 'Blocked', hint: 'A frown and a red badge' },
  { value: 'done', label: 'Done', hint: 'Beams under a halo of ribbons and sparkles' },
  { value: 'listening', label: 'Listening', hint: 'Tilts their head and nods gently' },
  { value: 'reading', label: 'Reading', hint: 'Looks down and scans each line' },
  { value: 'speaking', label: 'Speaking', hint: 'Moves their mouth and head as they talk' },
  { value: 'surprised', label: 'Surprised', hint: 'Lifts their head with an open mouth' },
  { value: 'stretching', label: 'Stretching', hint: 'Reaches up and leans from side to side' },
  { value: 'sleeping', label: 'Sleeping', hint: 'Closes their eyes and breathes slowly' },
];

/** A small line icon for each state, drawn on a 24-unit grid. */
const STATE_ICONS: Record<AvatarState, string> = {
  idle: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16ZM9 13.5c.8 1 1.8 1.5 3 1.5s2.2-.5 3-1.5M9.5 10h.01M14.5 10h.01',
  thinking: 'M5 5.5h14v10h-8l-4.5 3.5v-3.5H5ZM9 10.5h.01M12 10.5h.01M15 10.5h.01',
  working: 'M5 6h14v9.5H5ZM3 19h18',
  waiting: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16ZM12 8v4.2l2.8 1.8',
  blocked: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16ZM6.4 6.4l11.2 11.2',
  done: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16ZM8.5 12.3l2.4 2.4 4.6-4.9',
  listening: 'M5 15v-3a7 7 0 0 1 14 0v3M5 14.5h2.8v5H5ZM16.2 14.5H19v5h-2.8Z',
  reading: 'M4 6.5c3-1.2 6-1 8 1 2-2 5-2.2 8-1v11.5c-3-1.2-6-1-8 1-2-2-5-2.2-8-1ZM12 7.5V19',
  speaking: 'M12 3.5a3 3 0 0 1 3 3V11a3 3 0 0 1-6 0V6.5a3 3 0 0 1 3-3ZM6 11a6 6 0 0 0 12 0M12 17v3.5',
  surprised: 'M12 4.5v9.5M12 18.8h.01',
  stretching: 'M12 7.5a2 2 0 1 0 0-4a2 2 0 1 0 0 4ZM5 5l4.5 5h5L19 5M10 10v10M14 10v10',
  sleeping: 'M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10ZM15 4h3.5l-3.5 4h3.5',
};

const MOODS: Choice<AvatarMood>[] = AVATAR_MOODS.map((value) => ({ value, label: value.charAt(0).toUpperCase() + value.slice(1), hint: value }));

const FINISHES: Choice<PersonMaterial>[] = [
  { value: 'flat', label: 'Flat', hint: 'Smooth clay' },
  { value: 'fluffy', label: 'Fluffy', hint: 'Plush fur' },
  { value: 'comic', label: 'Comic', hint: 'Cel-shaded, inked outlines' },
];

type Tab = 'people' | 'hair' | 'face' | 'outfit' | 'extras' | 'json' | 'code';
const TABS: { id: Tab; label: string }[] = [
  { id: 'people', label: 'People' },
  { id: 'hair', label: 'Hair' },
  { id: 'face', label: 'Face' },
  { id: 'outfit', label: 'Outfit' },
  { id: 'extras', label: 'Extras' },
  { id: 'json', label: 'JSON' },
  { id: 'code', label: 'Code' },
];

const NAMES: Partial<Record<string, string>> = {
  'habesha-kemis': 'Habesha kemis',
  'glasses-round': 'Round',
  'glasses-square': 'Square',
  sunglasses: 'Shades',
  'side-part': 'Side part',
  'top-knot': 'Top knot',
  'slick-back': 'Slick back',
};
const nameOf = (s: string) => NAMES[s] ?? s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, ' ');
const choices = <T extends string>(values: readonly T[]): Choice<T>[] => values.map((value) => ({ value, label: nameOf(value), hint: nameOf(value) }));

/** The part of the portrait a tile shows, as a viewBox: the head for hair and hats, the eyes for glasses, the chest for clothes. */
const CROP = { head: '14 2 72 72', face: '24 26 52 52', bust: '18 46 64 64' } as const;

/** People: human avatars made of parts. */
export function People({ brand }: { brand?: ReactNode }) {
  // A shared link (see peopleShare.ts) opens on its person, finish, state and mood.
  const [shared] = useState(() => readPersonShare(window.location.search));
  const [person, setPerson] = useState<PersonDefinition>(() => structuredClone(shared.definition ?? people[0]) as PersonDefinition);
  const [nameInput, setNameInput] = useState('');
  const [state, setState] = useState<AvatarState>(shared.state ?? 'idle');
  const [mood, setMood] = useState<AvatarMood>(shared.mood ?? 'neutral');
  const [material, setMaterial] = useStoredState<PersonMaterial>('amsal:person-material', 'flat', (v) =>
    (PERSON_MATERIALS as readonly unknown[]).includes(v) ? (v as PersonMaterial) : 'flat',
  );
  const [tab, setTab] = useState<Tab>('people');
  const [follow, setFollow] = useStoredState<boolean>('amsal:follow-pointer', true, (v) => (typeof v === 'boolean' ? v : undefined));
  const [theme, setTheme] = useStoredState<'light' | 'dark'>('amsal:studio-theme', 'light', (v) => (v === 'dark' || v === 'light' ? v : undefined));
  const [copied, flashCopied] = useFlash();
  const [problem, setProblem] = useState<string | null>(shared.problem ?? null);
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});

  useEffect(() => {
    if (shared.material) setMaterial(shared.material);
    // Take the link once, then tidy the address so a reload doesn't undo later edits.
    if (window.location.search) window.history.replaceState(null, '', `${window.location.pathname}${window.location.hash}`);
  }, [shared, setMaterial]);

  const json = useMemo(() => `${JSON.stringify(person, null, 2)}\n`, [person]);
  const typescript = useMemo(() => `import type { PersonDefinition } from 'amsal-avatars';\n\nconst person: PersonDefinition = ${JSON.stringify(person, null, 2)};\n\nexport default person;\n`, [person]);
  const edit: Edit = (change) =>
    setPerson((current) => {
      const draft = structuredClone(current) as PersonDefinition;
      change(draft);
      return draft;
    });

  const selectPerson = (next: PersonDefinition) => {
    setNameInput('');
    setPerson(next);
  };

  useEffect(() => {
    if (!nameInput.trim()) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const next = await assignedAvatar(nameInput);
        if (!active || !next) return;
        setProblem(null);
        setPerson((current) => current.id === next.id ? { ...current, name: next.name } : next);
      } catch (error) {
        if (active) setProblem(error instanceof Error ? error.message : 'Unable to reserve an avatar in this browser.');
      }
    }, 150);
    return () => { active = false; window.clearTimeout(timer); };
  }, [nameInput]);

  const copy = async (text: string, fallback: string) => {
    if (await copyText(text)) {
      setProblem(null);
      flashCopied();
    } else setProblem(fallback);
  };
  const exportImage = () => {
    try {
      const svg = renderPersonSvg(person, { state, mood, material, size: 512, time: 0, reducedMotion: true, idPrefix: `${person.id}-` });
      downloadText(`${person.id}.svg`, 'image/svg+xml', `<?xml version="1.0" encoding="UTF-8"?>\n${svg}`);
      setProblem(null);
    } catch (error) {
      setProblem(`Couldn’t render ${person.name}: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  const [exporting, setExporting] = useState<string | null>(null);
  /** Render an animated export of the person as they are now; one at a time. */
  const exportClip = async (kind: 'gif' | 'video' | 'lottie') => {
    if (exporting) return;
    const look = { state, mood, material };
    const seconds = clipSeconds(state);
    setProblem(null);
    setExporting(kind === 'gif' ? 'Making the GIF…' : kind === 'video' ? `Recording the video (${seconds} s)…` : 'Making the Lottie file…');
    try {
      if (kind === 'gif') downloadBlob(`${person.id}.gif`, await exportGif(person, look, { size: 320, fps: 20, seconds }));
      else if (kind === 'video') {
        const { blob, extension } = await exportVideo(person, look, { size: 720, fps: 30, seconds });
        downloadBlob(`${person.id}.${extension}`, blob);
      } else downloadBlob(`${person.id}.lottie.json`, await exportLottie(person, look, { size: 256, fps: 15, seconds }));
    } catch (error) {
      setProblem(`Couldn’t export ${person.name}: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setExporting(null);
    }
  };
  const video = useMemo(() => videoFormat(), []);

  const onTabKey = (event: KeyboardEvent, index: number) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = TABS[(index + step + TABS.length) % TABS.length].id;
    setTab(next);
    tabRefs.current[next]?.focus();
  };

  const exportItems = [
    { label: 'Image', hint: `SVG still, ${material}${mood !== 'neutral' ? ', ' + mood : ''}`, onSelect: exportImage },
    { label: 'GIF', hint: 'Animated, for email, chat and READMEs', onSelect: () => void exportClip('gif') },
    ...(video ? [{ label: 'Video', hint: `Animated ${video.extension.toUpperCase()}, for social and slides`, onSelect: () => void exportClip('video') }] : []),
    { label: 'Lottie', hint: 'Animated, for Flutter, iOS and Android apps', onSelect: () => void exportClip('lottie') },
    { label: 'Definition', hint: 'JSON, the parts', onSelect: () => downloadText(`${person.id}.json`, 'application/json', json) },
    { label: 'TypeScript', hint: 'Typed, for amsal', onSelect: () => downloadText(`${person.id}.ts`, 'text/typescript', typescript) },
  ];
  const copyItems = [
    { label: 'JSON', hint: 'The definition', onSelect: () => void copy(json, 'Couldn’t reach the clipboard; use Export instead.') },
    {
      label: 'Link',
      hint: 'Opens it in this finish, state and mood',
      onSelect: () => {
        const link = personLink(`${window.location.origin}${window.location.pathname}`, person, { state, mood, material });
        void copy(link, `Couldn’t reach the clipboard. The link: ${link}`);
      },
    },
  ];

  return (
    <div className="studio" data-theme={theme}>
      <header className="studio-top">
        <div className="studio-top-left">
          {brand}
          <span className="studio-crumb" aria-hidden="true">/</span>
          <span className="studio-title">Studio</span>
        </div>
        <label className="studio-generator">
          <span className="sr-only">Generate an avatar from your name</span>
          <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 13.9 10 20.5 12l-6.6 2L12 20.5 10.1 14 3.5 12l6.6-2Z" /></svg>
          <input type="text" autoComplete="given-name" placeholder="Type a name to generate a person…" maxLength={48}
            value={nameInput} onChange={(event) => setNameInput(event.currentTarget.value)} />
        </label>
        <div className="studio-top-right">
          <MenuButton icon="copy" label="Copy" placement="bottom" done={copied ? 'Copied' : undefined} items={copyItems} />
          <MenuButton icon="download" label="Export" placement="bottom" primary items={exportItems} />
        </div>
      </header>

      <main className="people-app">
        <h1 className="sr-only">Amsal Studio</h1>

        <aside className="studio-tools" aria-label="Look">
          <div className="tool-card tool-theme" role="group" aria-label="Theme">
            <button type="button" aria-pressed={theme === 'dark'} aria-label="Dark theme" className={theme === 'dark' ? 'is-on' : ''} onClick={() => setTheme('dark')}>
              <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" /></svg>
            </button>
            <button type="button" aria-pressed={theme === 'light'} aria-label="Light theme" className={theme === 'light' ? 'is-on' : ''} onClick={() => setTheme('light')}>
              <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" /></svg>
            </button>
          </div>
          <div className="tool-card">
            <p className="tool-label">Finish</p>
            <RadioGroup
              label="Finish"
              value={material}
              options={FINISHES}
              onChange={setMaterial}
              className="face-segmented"
              itemClassName="face-option"
              tips
              render={(o) => (
                <>
                  <FinishGlyph material={o.value} />
                  <span>{o.label}</span>
                </>
              )}
            />
          </div>
          <div className="tool-card tool-follow">
            <label className="people-switch">
              <Toggle on={follow} label="Eyes follow the cursor" onChange={setFollow} />
              Follow cursor
            </label>
          </div>
          <div className="tool-card">
            <p className="tool-label">Emotion</p>
            <RadioGroup label="Emotion" value={mood} options={MOODS} onChange={setMood} className="mood-grid" itemClassName="mood-chip" />
          </div>
        </aside>

        <section className="people-stage" aria-label={`${person.name} preview`}>
          <div className="people-portrait">
            <PersonAvatar definition={person} state={state} mood={mood} material={material} followPointer={follow} label={person.name} />
          </div>
          <p className="people-name">
            {person.name}
            <small>{STATES.find((s) => s.value === state)?.hint}</small>
          </p>
          <div className="state-dock">
            <RadioGroup
              label="State"
              value={state}
              options={STATES}
              onChange={setState}
              className="state-grid"
              itemClassName="state-tile"
              tips
              render={(o) => (
                <>
                  <svg className="state-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={STATE_ICONS[o.value]} /></svg>
                  <span>{o.label}</span>
                </>
              )}
            />
          </div>
          <span className="sr-only" role="status">{copied ? 'Copied' : exporting ?? ''}</span>
          {exporting ? <p className="note note-busy" aria-hidden="true">{exporting}</p> : null}
          {problem ? <p className="note note-error" role="alert">{problem}</p> : null}
        </section>

        <section className="picker people-picker" aria-label="Person editor">
          <div className="tabs">
            <div role="tablist" aria-label="Editor sections" className="tablist">
              {TABS.map((t, index) => (
                <button
                  key={t.id}
                  ref={(el) => {
                    tabRefs.current[t.id] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`ptab-${t.id}`}
                  aria-selected={tab === t.id}
                  aria-controls={`ptabpanel-${t.id}`}
                  tabIndex={tab === t.id ? 0 : -1}
                  className={tab === t.id ? 'tab is-on' : 'tab'}
                  onClick={() => setTab(t.id)}
                  onKeyDown={(e) => onTabKey(e, index)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <div className="people-panel" role="tabpanel" id={`ptabpanel-${tab}`} aria-labelledby={`ptab-${tab}`}>
            {tab === 'people' ? <CastPanel person={person} material={material} onPick={(p) => selectPerson(structuredClone(p) as PersonDefinition)} /> : null}
            {tab === 'hair' ? <HairPanel person={person} edit={edit} /> : null}
            {tab === 'face' ? <FacePanel person={person} edit={edit} /> : null}
            {tab === 'outfit' ? <OutfitPanel person={person} edit={edit} /> : null}
            {tab === 'extras' ? <ExtrasPanel person={person} edit={edit} /> : null}
            {tab === 'code' ? <CodePanel person={person} look={{ state, mood, material, follow }} onCopy={(text) => void copy(text, 'Couldn’t reach the clipboard; select the code and copy it.')} /> : null}
            {tab === 'json' ? <JsonPanel person={person} json={json} edit={(change) => { setNameInput(''); edit(change); }} onLoad={selectPerson} onCopy={() => void copy(json, 'Couldn’t reach the clipboard.')} /> : null}
          </div>
          {tab === 'people' ? (
            <Swatches label="Skin tone" colors={SKINS} value={person.skin} onPick={(c) => edit((d) => void (d.skin = c))} />
          ) : tab === 'hair' ? (
            <Swatches label="Hair color" colors={HAIR_COLORS} value={person.hair.color} onPick={(c) => edit((d) => void (d.hair.color = c))} />
          ) : tab === 'outfit' ? (
            <Swatches label="Outfit color" colors={CLOTH} value={person.outfit.color} onPick={(c) => edit((d) => void (d.outfit.color = c))} />
          ) : null}
        </section>
      </main>
    </div>
  );
}

type Edit = (change: (draft: PersonDefinition) => void) => void;

/* ------------------------------------------------------------------ panels */

function CastPanel({ person, material, onPick }: { person: PersonDefinition; material: PersonMaterial; onPick: (p: PersonDefinition) => void }) {
  return (
    <ul className="people-grid people-cast" aria-label="Cast">
      {people.map((p) => (
        <li key={p.id}>
          <button type="button" className="people-tile" aria-pressed={person.id === p.id} aria-label={p.name} onClick={() => onPick(p)}>
            <span className="people-tile-art">
              <PersonAvatar definition={p} material={material} still label="" />
            </span>
            <span className="people-tile-name">{p.name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function HairPanel({ person, edit }: { person: PersonDefinition; edit: Edit }) {
  // Hats hide the hair: the tiles show each style bare.
  const bare = { ...person, accessories: person.accessories?.filter((a) => !HATS.includes(a.kind)) };
  return (
    <>
      <TileGrid
        label="Hairstyle"
        crop={CROP.head}
        options={HAIR_STYLES}
        value={person.hair.style}
        variant={(style: HairStyle) => ({ ...bare, hair: { ...person.hair, style } })}
        onPick={(style) => edit((d) => void (d.hair.style = style))}
      />
      <div className="people-row">
        <span className="people-row-label">Dyed tips</span>
        <Toggle
          on={!!person.hair.tips}
          label="Dyed tips"
          onChange={(on) =>
            edit((d) => {
              if (on) d.hair.tips = '#3b6cf0';
              else delete d.hair.tips;
            })
          }
        />
        {person.hair.tips ? (
          <MiniSwatches label="Tips color" colors={[...HAIR_COLORS, '#3b6cf0', '#ff4fa3']} value={person.hair.tips} onPick={(c) => edit((d) => void (d.hair.tips = c))} />
        ) : null}
      </div>
    </>
  );
}

function FacePanel({ person, edit }: { person: PersonDefinition; edit: Edit }) {
  const face = person.face ?? {};
  const set = <K extends keyof NonNullable<PersonDefinition['face']>>(key: K, value: NonNullable<PersonDefinition['face']>[K] | undefined) =>
    edit((d) => {
      const next = { ...d.face, [key]: value };
      if (value === undefined) delete next[key];
      if (Object.keys(next).length) d.face = next;
      else delete d.face;
    });
  const beard = person.age !== 'child' && face.facialHair !== undefined && face.facialHair !== 'none';
  return (
    <div className="people-rows">
      <PillRow label="Age" options={AGES} value={person.age ?? 'adult'} onChange={(v) => edit((d) => {
        if (v === 'adult') delete d.age;
        else d.age = v;
      })} />
      <PillRow label="Mouth" options={MOUTH_STYLES} value={face.mouth ?? 'smile'} onChange={(v) => set('mouth', v === 'smile' ? undefined : v)} />
      <PillRow label="Brows" options={BROW_STYLES} value={face.brows ?? 'soft'} onChange={(v) => set('brows', v === 'soft' ? undefined : v)} />
      <PillRow label="Nose" options={NOSE_STYLES} value={face.nose ?? 'button'} onChange={(v) => set('nose', v === 'button' ? undefined : v)} />
      {person.age === 'child' ? null : <PillRow label="Facial hair" options={FACIAL_HAIR} value={face.facialHair ?? 'none'} onChange={(v) => set('facialHair', v === 'none' ? undefined : v)} />}
      {beard ? (
        <div className="people-row">
          <span className="people-row-label">Beard color</span>
          <MiniSwatches label="Beard color" colors={HAIR_COLORS} value={face.facialHairColor ?? person.hair.color} onPick={(c) => set('facialHairColor', c)} />
        </div>
      ) : null}
      <div className="people-row">
        <span className="people-row-label">Details</span>
        <div className="people-toggles">
          <span className="people-switch">
            <Toggle on={!!face.freckles} label="Freckles" onChange={(on) => set('freckles', on || undefined)} />
            Freckles
          </span>
          <span className="people-switch">
            <Toggle on={face.blush !== false} label="Blush" onChange={(on) => set('blush', on ? undefined : false)} />
            Blush
          </span>
        </div>
      </div>
    </div>
  );
}

function OutfitPanel({ person, edit }: { person: PersonDefinition; edit: Edit }) {
  const everyday = OUTFIT_STYLES.filter((s) => !TRADITIONAL.includes(s));
  const variant = (style: OutfitStyle) => ({ ...person, outfit: { ...person.outfit, style } });
  const traditional = TRADITIONAL.includes(person.outfit.style);
  const pick = (style: OutfitStyle) =>
    edit((d) => {
      // Traditional cotton is white: switching to it from a coloured top starts from cream.
      if (TRADITIONAL.includes(style) && !TRADITIONAL.includes(d.outfit.style)) d.outfit.color = '#f7f2e7';
      d.outfit.style = style;
    });
  return (
    <>
      <h3 className="people-subhead">Everyday</h3>
      <TileGrid label="Everyday" crop={CROP.bust} options={everyday} value={person.outfit.style} variant={variant} onPick={pick} />
      <h3 className="people-subhead">Ethiopian traditional</h3>
      <TileGrid label="Ethiopian traditional" crop={CROP.bust} options={TRADITIONAL} value={person.outfit.style} variant={variant} onPick={pick} />
      <div className="people-row">
        <span className="people-row-label">{traditional ? 'Tibeb' : 'Accent'}</span>
        <MiniSwatches
          label={traditional ? 'Tibeb color' : 'Accent color'}
          colors={['#f6f3ec', '#2f8f5a', '#c8312f', '#6a3fb0', '#1f7cf2', '#e2b13c', '#1f1f26', '#ec4899']}
          value={person.outfit.accent ?? (traditional ? '#2f8f5a' : '#f6f3ec')}
          onPick={(c) => edit((d) => void (d.outfit.accent = c))}
        />
      </div>
    </>
  );
}

function ExtrasPanel({ person, edit }: { person: PersonDefinition; edit: Edit }) {
  const has = (kind: AccessoryKind) => person.accessories?.some((a) => a.kind === kind) ?? false;
  const without = (group: readonly AccessoryKind[]) => (person.accessories ?? []).filter((a) => !group.includes(a.kind));
  const wear = (group: readonly AccessoryKind[], kind: AccessoryKind | 'none') =>
    edit((d) => {
      const rest = (d.accessories ?? []).filter((a) => !group.includes(a.kind));
      d.accessories = kind === 'none' ? rest : [...rest, { kind }];
      if (!d.accessories.length) delete d.accessories;
    });
  const recolor = (group: readonly AccessoryKind[], color: string) =>
    edit((d) => {
      d.accessories = (d.accessories ?? []).map((a) => (group.includes(a.kind) ? { ...a, color } : a));
    });
  const hat = HATS.find(has) ?? 'none';
  const glasses = GLASSES.find(has) ?? 'none';
  const colorOf = (kind: string) => person.accessories?.find((a) => a.kind === kind)?.color;
  return (
    <>
      <h3 className="people-subhead">Hat</h3>
      <TileGrid
        label="Hat"
        crop={CROP.head}
        options={['none', ...HATS]}
        value={hat}
        variant={(kind) => ({ ...person, accessories: kind === 'none' ? without(HATS) : [...without(HATS), { kind: kind as AccessoryKind }] })}
        onPick={(kind) => wear(HATS, kind as AccessoryKind | 'none')}
      />
      {hat !== 'none' ? (
        <div className="people-row">
          <span className="people-row-label">Hat color</span>
          <MiniSwatches label="Hat color" colors={CLOTH} value={colorOf(hat) ?? (hat === 'cap' ? '#2f6fde' : '#e0504a')} onPick={(c) => recolor(HATS, c)} />
        </div>
      ) : null}
      <h3 className="people-subhead">Glasses</h3>
      <TileGrid
        label="Glasses"
        crop={CROP.face}
        options={['none', ...GLASSES]}
        value={glasses}
        variant={(kind) => ({ ...person, accessories: kind === 'none' ? without(GLASSES) : [...without(GLASSES), { kind: kind as AccessoryKind }] })}
        onPick={(kind) => wear(GLASSES, kind as AccessoryKind | 'none')}
      />
      {([
        { label: 'Face covering', options: FACE_COVERINGS, crop: CROP.face },
        { label: 'Audio', options: AUDIO_ACCESSORIES, crop: CROP.head },
      ] as const).map(({ label, options, crop }) => {
        const selected = options.find(has) ?? 'none';
        return (
          <div key={label}>
            <h3 className="people-subhead">{label}</h3>
            <TileGrid<AccessoryKind | 'none'> label={label} crop={crop}
              options={['none', ...options]} value={selected}
              variant={(kind) => ({ ...person, accessories: kind === 'none' ? without(options) : [...without(options), { kind }] })}
              onPick={(kind) => wear(options, kind)} />
            {selected !== 'none' && (
              <div className="people-row">
                <span className="people-row-label">Color</span>
                <MiniSwatches label={label + ' color'} colors={CLOTH} value={colorOf(selected) ?? ACCESSORY_COLORS[selected]} onPick={(c) => recolor(options, c)} />
              </div>
            )}
          </div>
        );
      })}
      <h3 className="people-subhead">Jewelry</h3>
      <span className="people-switch">
        <Toggle on={has('earrings')} label="Earrings" onChange={(on) => wear(['earrings'], on ? 'earrings' : 'none')} />
        Earrings
      </span>
    </>
  );
}

const TARGETS: Choice<SnippetTarget>[] = [
  { value: 'react', label: 'React', hint: 'Vite, Create React App, Remix' },
  { value: 'next', label: 'Next.js', hint: 'App Router, server components' },
  { value: 'native', label: 'React Native', hint: 'Expo or bare, iOS and Android' },
  { value: 'html', label: 'HTML', hint: 'Any page, no build step' },
];

/** Use in code: the install line and a file to paste, for this person in this state, mood and finish. */
function CodePanel({ person, look, onCopy }: { person: PersonDefinition; look: Look; onCopy: (text: string) => void }) {
  const [target, setTarget] = useStoredState<SnippetTarget>('amsal:code-target', 'react', (v) =>
    TARGETS.some((t) => t.value === v) ? (v as SnippetTarget) : undefined,
  );
  const code = snippet(target, person, look);
  return (
    <div className="people-json">
      <RadioGroup label="Where" value={target} options={TARGETS} onChange={setTarget} className="pills people-pills" itemClassName="pill" />
      <div className="people-code">
        <pre>
          <code>{code.install}</code>
        </pre>
        {code.install.includes(' ') && !code.install.startsWith('No ') ? (
          <button type="button" className="btn btn-sm" onClick={() => onCopy(code.install)}>
            Copy
          </button>
        ) : null}
      </div>
      {code.note ? <p className="people-code-note">{code.note}</p> : null}
      <p className="people-code-file">{code.file}</p>
      <div className="people-code">
        <pre>
          <code>{code.code}</code>
        </pre>
        <button type="button" className="btn btn-sm" onClick={() => onCopy(code.code)}>
          Copy
        </button>
      </div>
    </div>
  );
}

function JsonPanel({ person, json, edit, onLoad, onCopy }: { person: PersonDefinition; json: string; edit: Edit; onLoad: (p: PersonDefinition) => void; onCopy: () => void }) {
  const [text, setText] = useState('');
  const [errors, setErrors] = useState<string[] | null>(null);
  const load = () => {
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      setErrors(['That isn’t JSON.']);
      return;
    }
    const result = validatePerson(raw);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors(null);
    setText('');
    onLoad(result.value);
  };
  return (
    <div className="people-json">
      <label className="people-field">
        <span>Name</span>
        <input
          value={person.name}
          maxLength={48}
          onChange={(e) =>
            edit((d) => {
              d.name = e.target.value || 'Person';
              d.id = slug(d.name);
            })
          }
        />
      </label>
      <div className="people-code">
        <pre>
          <code>{json}</code>
        </pre>
        <button type="button" className="btn btn-sm" onClick={onCopy}>
          Copy
        </button>
      </div>
      <label className="people-field people-field-stack">
        <span>Import a person</span>
        <textarea rows={4} value={text} placeholder='{ "version": 1, "kind": "person", … }' onChange={(e) => setText(e.target.value)} />
      </label>
      <div>
        <button type="button" className="btn btn-sm" onClick={load} disabled={!text.trim()}>
          Load
        </button>
      </div>
      {errors ? (
        <ul className="people-errors" role="alert">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ pieces */

/** Choices shown as small portraits of the person wearing each one, cropped to the part that changes. */
function TileGrid<T extends string>({ label, crop, options, value, variant, onPick }: { label: string; crop: string; options: readonly T[]; value: T; variant: (option: T) => PersonDefinition; onPick: (option: T) => void }) {
  return (
    <ul className="people-grid" aria-label={label}>
      {options.map((option) => {
        const svg = renderPersonSvg(variant(option), { reducedMotion: true, idPrefix: `t-${label.replace(/\W/g, '')}-${option}-` }).replace('viewBox="0 0 100 100"', `viewBox="${crop}"`);
        return (
          <li key={option}>
            <button type="button" className="people-tile" aria-pressed={value === option} onClick={() => onPick(option)}>
              <span className="people-tile-art" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
              <span className="people-tile-name">{option === 'none' ? 'None' : nameOf(option)}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function PillRow<T extends string>({ label, options, value, onChange }: { label: string; options: readonly T[]; value: T; onChange: (value: T) => void }) {
  return (
    <div className="people-row">
      <span className="people-row-label">{label}</span>
      <RadioGroup label={label} value={value} options={choices(options)} onChange={onChange} className="pills people-pills" itemClassName="pill" />
    </div>
  );
}

function Toggle({ on, label, onChange }: { on: boolean; label: string; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={on ? 'people-toggle is-on' : 'people-toggle'} onClick={() => onChange(!on)}>
      <span />
    </button>
  );
}

/** The editor's color bar: presets, then any color from the system picker. */
function Swatches({ label, colors, value, onPick }: { label: string; colors: string[]; value: string; onPick: (color: string) => void }) {
  const current = value.toLowerCase();
  const custom = !colors.includes(current);
  return (
    <div className="swatches" role="group" aria-label={label}>
      {colors.map((c) => (
        <button key={c} type="button" className="swatch" style={{ '--swatch': c } as CSSProperties} aria-label={`${label} ${c}`} aria-pressed={current === c} onClick={() => onPick(c)} />
      ))}
      <label className={custom ? 'swatch swatch-custom is-on' : 'swatch swatch-custom'} style={custom ? ({ '--swatch': value } as CSSProperties) : undefined} data-tip={custom ? `Custom ${value}` : 'Custom color'}>
        <input type="color" aria-label={`Custom ${label.toLowerCase()}`} value={fullHex(value)} onChange={(e) => onPick(e.target.value)} />
      </label>
    </div>
  );
}

function MiniSwatches(props: { label: string; colors: string[]; value: string; onPick: (color: string) => void }) {
  return (
    <div className="people-mini">
      <Swatches {...props} />
    </div>
  );
}

/** The editor's finish glyphs, and a comic one: a face in a bold ink outline, half in hard shadow. */
function FinishGlyph({ material }: { material: PersonMaterial }): ReactNode {
  if (material !== 'comic') return <Face material={material} />;
  return (
    <svg className="face-glyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="7.2" fill="none" stroke="currentColor" strokeWidth="2.4" />
      <path d="M12 4.8a7.2 7.2 0 0 1 7.2 7.2H12Z" fill="currentColor" opacity=".45" />
      <rect x="9" y="10.2" width="1.9" height="3.2" rx=".95" fill="currentColor" />
      <rect x="13.1" y="10.2" width="1.9" height="3.2" rx=".95" fill="currentColor" />
    </svg>
  );
}

function fullHex(c: string): string {
  return /^#[0-9a-f]{3}$/i.test(c) ? `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}` : c;
}

function slug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'person';
}
