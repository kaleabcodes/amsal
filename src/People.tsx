import {
  AlertCircleIcon,
  Book02Icon,
  BulbIcon,
  CheckmarkCircle02Icon,
  HeadphonesIcon,
  HourglassIcon,
  LaptopIcon,
  Mic01Icon,
  SmileIcon,
  UnavailableIcon,
  Yoga01Icon,
  ZzzIcon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import {
  ACCESSORY_COLORS,
  AGES,
  AUDIO_ACCESSORIES,
  FACE_COVERINGS,
  BROW_STYLES,
  EYE_SHAPES,
  LIP_SHAPES,
  FACIAL_HAIR,
  HAIR_STYLES,
  MOUTH_STYLES,
  NOSE_STYLES,
  OUTFIT_STYLES,
  PERSON_MATERIALS,
  PORTRAITS, PORTRAIT_FEATURES, asPortrait, portraitPreset, type PortraitPreset,
  type Portrait, type PortraitFeature,
  renderPersonSvg,
  type AccessoryKind,
  type AvatarMood,
  type AvatarState,
  type HairStyle,
  type OutfitStyle,
  type PersonDefinition,
  type PersonMaterial,
} from './core';
import { AVATAR_MOODS } from './core/types';
import { getPerson, people } from './examples';
import { PersonAvatar } from './PersonAvatar';
import { personLink, readPersonShare } from './peopleShare';
import { copyText, downloadBlob, downloadText } from './studio/files';
import { clipSeconds, estimateClipSizes, exportGif, exportLottie, exportTalkingVideo, exportVideo, videoFormat } from './studio/animatedExport';
import { useVoice } from './useAvatarAssistant';
import type { Voice } from './voice';
import { voiceFor } from './site/assistantPick';
import { useFlash, useStoredState } from './studio/hooks';
import { CLOTH, HAIR_COLORS, SKINS } from './studio/look';
import { Face, RadioGroup } from './studio/pickers';
import { Icon, MenuButton, type Choice } from './studio/ui';
import { snippet, type Look, type SnippetTarget } from './studio/snippets';
import './studio.css';

const HATS: AccessoryKind[] = ['beanie', 'cap'];

const NATURAL_HAIR = ['#14100e', '#21170f', '#2f2017', '#3d2a1c', '#55382a', '#6e4630', '#8a5a36', '#a8743f', '#c9995a', '#dcbd7a', '#9b4a2c'];
const GRAY_HAIR = ['#8d8d8d', '#a9a9a9', '#c8c8c8', '#e2e2e2'];
const NATURAL_EYES = ['almond', 'almond', 'round', 'upturned', 'downturned', 'hooded', 'monolid'] as const;
const NATURAL_NOSES = ['button', 'round', 'long', 'wide', 'narrow'] as const;
const NATURAL_LIPS = ['medium', 'medium', 'full', 'thin', 'wide'] as const;
const GLASSES: AccessoryKind[] = ['glasses-round', 'glasses-square', 'sunglasses'];
const TRADITIONAL: OutfitStyle[] = ['habesha-kemis', 'netela', 'embroidered-tunic', 'kuta', 'gabi', 'jano', 'kaba', 'zuria'];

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

const STATE_ICONS: Record<AvatarState, IconSvgElement> = {
  idle: SmileIcon,
  thinking: BulbIcon,
  working: LaptopIcon,
  waiting: HourglassIcon,
  blocked: UnavailableIcon,
  done: CheckmarkCircle02Icon,
  listening: HeadphonesIcon,
  reading: Book02Icon,
  speaking: Mic01Icon,
  surprised: AlertCircleIcon,
  stretching: Yoga01Icon,
  sleeping: ZzzIcon,
};

const MOODS: Choice<AvatarMood>[] = AVATAR_MOODS.map((value) => ({ value, label: value.charAt(0).toUpperCase() + value.slice(1), hint: value }));

const FINISHES: Choice<PersonMaterial>[] = [
  { value: 'flat', label: 'Flat', hint: 'Smooth clay' },
  { value: 'porcelain', label: 'Porcelain', hint: 'Satin ceramic with painted leaves' },
  { value: 'paper', label: 'Cut Paper', hint: 'Layered matte cutouts' },
];

type Tab = 'people' | 'hair' | 'face' | 'outfit' | 'extras' | 'voice' | 'code';
const TABS: { id: Tab; label: string }[] = [
  { id: 'people', label: 'People' },
  { id: 'hair', label: 'Hair' },
  { id: 'face', label: 'Face' },
  { id: 'outfit', label: 'Outfit' },
  { id: 'extras', label: 'Extras' },
  { id: 'voice', label: 'Voice' },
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

const CROP = { head: '14 2 72 72', face: '24 26 52 52', bust: '18 46 64 64' } as const;

export function People({ brand }: { brand?: ReactNode }) {
  const [shared] = useState(() => readPersonShare(window.location.search));
  const [person, setPerson] = useState<PersonDefinition>(() => structuredClone(shared.definition ?? people[0]) as PersonDefinition);
  const [state, setState] = useState<AvatarState>(shared.state ?? 'idle');
  const activeState = STATES.find((option) => option.value === state)!;
  const [mood, setMood] = useState<AvatarMood>(shared.mood ?? 'neutral');
  const [material, setMaterial] = useStoredState<PersonMaterial>('amsal:person-material', 'flat', (v) =>
    (PERSON_MATERIALS as readonly unknown[]).includes(v) ? (v as PersonMaterial) : 'flat',
  );
  const [tab, setTab] = useState<Tab>('people');
  const voice = useVoice();
  const [talking, setTalking] = useState(false);
  useEffect(() => (voice ? voice.onChange(setTalking) : undefined), [voice]);
  const [paused, setPaused] = useState(false);
  const [follow, setFollow] = useStoredState<boolean>('amsal:follow-pointer', true, (v) => (typeof v === 'boolean' ? v : undefined));
  const [theme, setTheme] = useStoredState<'light' | 'dark'>('amsal:studio-theme', 'light', (v) => (v === 'dark' || v === 'light' ? v : undefined));
  const [copied, flashCopied] = useFlash();
  const [problem, setProblem] = useState<string | null>(shared.problem ?? null);
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});

  useEffect(() => {
    if (shared.material) setMaterial(shared.material);
    if (window.location.search) window.history.replaceState(null, '', `${window.location.pathname}${window.location.hash}`);
  }, [shared, setMaterial]);

  const json = useMemo(() => `${JSON.stringify(person, null, 2)}\n`, [person]);
  const typescript = useMemo(() => `import type { PersonDefinition } from 'amsal-avatars';\n\nconst person: PersonDefinition = ${JSON.stringify(person, null, 2)};\n\nexport default person;\n`, [person]);
  const current = useRef(person);
  current.current = person;
  const past = useRef<PersonDefinition[]>([]);
  const future = useRef<PersonDefinition[]>([]);
  const [, setHistoryTick] = useState(0);
  const change = (next: PersonDefinition) => {
    if (next === current.current) return;
    past.current = [...past.current.slice(-59), current.current];
    future.current = [];
    setPerson(next);
    setHistoryTick((n) => n + 1);
  };
  const step = (from: { current: PersonDefinition[] }, to: { current: PersonDefinition[] }) => {
    const target = from.current[from.current.length - 1];
    if (!target) return;
    from.current = from.current.slice(0, -1);
    to.current = [...to.current, current.current];
    setPerson(target);
    setHistoryTick((n) => n + 1);
  };
  const undo = () => step(past, future);
  const redo = () => step(future, past);
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || (e.target as HTMLElement).closest('input, textarea, [contenteditable]')) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) { e.preventDefault(); undo(); }
      else if ((key === 'z' && e.shiftKey) || key === 'y') { e.preventDefault(); redo(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const edit: Edit = (changeDraft) => {
    const draft = structuredClone(current.current) as PersonDefinition;
    changeDraft(draft);
    change(draft);
  };

  const selectPerson = (next: PersonDefinition) => {
    change(next);
  };

  const shuffle = () => {
    const r = (n: number) => Math.floor(Math.random() * n);
    const base = people[r(people.length)];
    const id = `shuffle-${Math.random().toString(36).slice(2, 8)}`;
    const senior = base.age === 'senior';
    const [sr, sg, sb] = [1, 3, 5].map((i) => parseInt(base.skin.length === 4 ? base.skin[(i + 1) / 2].repeat(2) : base.skin.slice(i, i + 2), 16));
    const darkSkin = 0.3 * sr + 0.59 * sg + 0.11 * sb < 140;
    const shades = darkSkin ? NATURAL_HAIR.slice(0, 6) : NATURAL_HAIR;
    const hairColor = base.hair.style === 'none' || Math.random() < 0.5 ? base.hair.color : senior ? GRAY_HAIR[r(GRAY_HAIR.length)] : shades[r(shades.length)];
    const next: PersonDefinition = {
      ...base,
      id,
      hair: { style: base.hair.style, color: hairColor },
      face: {
        ...base.face,
        eyeShape: NATURAL_EYES[r(NATURAL_EYES.length)],
        nose: NATURAL_NOSES[r(NATURAL_NOSES.length)],
        lips: NATURAL_LIPS[r(NATURAL_LIPS.length)],
      },
      outfit: { ...base.outfit, color: CLOTH[r(CLOTH.length)] },
    };
    change(asPortrait(next));
  };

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

  const estimateKey = JSON.stringify([person, state, mood, material]);
  const [estimate, setEstimate] = useState<{key: string; sizes: Awaited<ReturnType<typeof estimateClipSizes>>} | null>(null);
  const estimateRequest = useRef(0);
  const estimateExports = async () => {
    if (estimate?.key === estimateKey) return;
    const request = ++estimateRequest.current;
    try {
      const sizes = await estimateClipSizes(person, {state, mood, material}, clipSeconds(state));
      if (request === estimateRequest.current) setEstimate({key: estimateKey, sizes});
    } catch {}
  };
  const sizeHint = (kind: 'gif' | 'lottie' | 'video') => estimate?.key === estimateKey
    ? ` · about ${(estimate.sizes[kind] / 1_000_000).toFixed(1)} MB` : '';
  const exportItems = [
    { label: 'Image', hint: `SVG still, ${material}${mood !== 'neutral' ? ', ' + mood : ''}`, onSelect: exportImage },
    { label: 'GIF', hint: 'Animated GIF' + sizeHint('gif'), onSelect: () => void exportClip('gif') },
    ...(video ? [{ label: 'Video', hint: `Animated ${video.extension.toUpperCase()}, for social and slides` + sizeHint('video'), onSelect: () => void exportClip('video') }] : []),
    { label: 'Lottie', hint: 'Frame-based Lottie with embedded PNGs' + sizeHint('lottie'), onSelect: () => void exportClip('lottie') },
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
        <div className="studio-top-right">
          <div className="studio-history" role="group" aria-label="History">
            <button type="button" className="studio-icon-btn" onClick={undo} disabled={!past.current.length} aria-label="Undo" title="Undo (Ctrl+Z)"><Icon name="undo" /></button>
            <button type="button" className="studio-icon-btn" onClick={redo} disabled={!future.current.length} aria-label="Redo" title="Redo (Ctrl+Shift+Z)"><Icon name="redo" /></button>
            <button type="button" className="studio-icon-btn" onClick={shuffle} aria-label="Random person" title="Random person"><Icon name="shuffle" /></button>
          </div>
          <MenuButton icon="copy" label="Copy" placement="bottom" done={copied ? 'Copied' : undefined} items={copyItems} />
          <MenuButton icon="download" label="Export" placement="bottom" primary items={exportItems} onOpen={() => void estimateExports()} />
        </div>
      </header>

      <main className="people-app">
        <h1 className="sr-only">Amsal Studio</h1>

        <aside className="studio-tools" aria-label="Look">
          <div className="tool-card tool-theme" role="group" aria-label="Theme">
            <button type="button" aria-pressed={theme === 'dark'} aria-label="Dark theme" className={theme === 'dark' ? 'is-on' : ''} onClick={() => setTheme('dark')}>
              <Icon name="moon" />
            </button>
            <button type="button" aria-pressed={theme === 'light'} aria-label="Light theme" className={theme === 'light' ? 'is-on' : ''} onClick={() => setTheme('light')}>
              <Icon name="sun" />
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
            <PersonAvatar definition={person} state={state} mood={mood} material={material} followPointer={follow} still={paused && !talking} label={person.name} {...(talking && voice ? { state: 'speaking' as const, speech: voice.level, mouth: voice.mouth } : {})} />
          </div>
          <p className="people-name">
            {person.name}
            <small>{activeState.hint}</small>
          </p>
          <button className="preview-pause" type="button" aria-pressed={paused} onClick={() => setPaused(!paused)}>
            {paused ? 'Resume preview' : 'Pause preview'}
          </button>
          <div className="state-dock">
            <RadioGroup
              label="Animation state"
              value={state}
              options={STATES}
              onChange={setState}
              className="state-nav"
              itemClassName="state-item"
              render={(option) => (
                <>
                  <span className="state-symbol" aria-hidden="true">
                    <HugeiconsIcon icon={STATE_ICONS[option.value]} size={20} strokeWidth={1.7} color="currentColor" />
                  </span>
                  {option.label}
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
            {tab === 'people' ? <DescribeBox name={person.name} onPerson={(p) => selectPerson(p)} /> : null}
            {tab === 'people' ? <CastPanel person={person} material={material} onPick={(p) => selectPerson(structuredClone(p) as PersonDefinition)} /> : null}
            {tab === 'hair' ? <HairPanel person={person} edit={edit} /> : null}
            {tab === 'face' ? <FacePanel person={person} edit={edit} /> : null}
            {tab === 'outfit' ? <OutfitPanel person={person} edit={edit} /> : null}
            {tab === 'extras' ? <ExtrasPanel person={person} edit={edit} /> : null}
            {tab === 'voice' ? <VoicePanel person={person} voice={voice} look={{ mood, material }} /> : null}
            {tab === 'code' ? <CodePanel person={person} look={{ state, mood, material, follow }} onCopy={(text) => void copy(text, 'Couldn’t reach the clipboard; select the code and copy it.')} /> : null}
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

const VOICES = [
  { value: 'Kore', label: 'Kore', hint: 'Clear and warm' },
  { value: 'Sulafat', label: 'Sulafat', hint: 'Soft and warm' },
  { value: 'Puck', label: 'Puck', hint: 'Bright and lively' },
  { value: 'Charon', label: 'Charon', hint: 'Deep and calm' },
];

function VoicePanel({ person, voice, look }: { person: PersonDefinition; voice: Voice | null; look: { mood: AvatarMood; material: PersonMaterial } }) {
  const [text, setText] = useState('');
  const [chosen, setChosen] = useState<string | null>(null);
  const [busy, setBusy] = useState<'speak' | 'video' | null>(null);
  const [note, setNote] = useState('');
  const [progress, setProgress] = useState(0);
  const clip = useRef<{ key: string; audio: Blob } | null>(null);
  const line = text.trim() || `Hi, I’m ${person.name}. It’s nice to meet you!`;
  const voiceName = chosen ?? voiceFor(person.id);

  const audioFor = async () => {
    const key = `${voiceName}|${look.mood}|${line}`;
    if (clip.current?.key === key) return clip.current.audio;
    const res = await fetch('api/speak', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: line, mood: look.mood, voice: voiceName }) });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      throw new Error(res.status === 404 ? 'Voices need the site’s server.' : (data?.error ?? 'The voice didn’t answer. Try again.'));
    }
    const audio = await res.blob();
    clip.current = { key, audio };
    return audio;
  };

  const speak = async () => {
    if (!voice || busy) return;
    setBusy('speak');
    setNote('');
    try {
      await voice.play(await audioFor());
    } catch (error) {
      setNote(error instanceof Error ? error.message : 'That didn’t work. Try again.');
    } finally {
      setBusy(null);
    }
  };

  const video = async () => {
    if (busy) return;
    setBusy('video');
    setNote('');
    setProgress(0);
    try {
      const { blob, extension } = await exportTalkingVideo(person, { mood: look.mood, material: look.material }, await audioFor(), { onProgress: setProgress });
      downloadBlob(`${person.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'person'}-talking.${extension}`, blob);
    } catch (error) {
      setNote(error instanceof Error ? error.message : 'The video couldn’t be made.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="voice-panel">
      <label htmlFor="voice-line">What should {person.name} say?</label>
      <textarea id="voice-line" value={text} maxLength={300} rows={3} onChange={(e) => setText(e.currentTarget.value)} placeholder={`Hi, I’m ${person.name}. It’s nice to meet you!`} />
      <RadioGroup label="Voice" value={voiceName} options={VOICES} onChange={(value) => setChosen(value)} className="mood-grid" itemClassName="mood-chip" />
      <div className="voice-actions">
        <button type="button" className="voice-btn is-primary" onClick={() => void speak()} disabled={!!busy || !voice}>
          {busy === 'speak' ? 'Getting the voice…' : 'Speak'}
        </button>
        <button type="button" className="voice-btn" onClick={() => void video()} disabled={!!busy}>
          {busy === 'video' ? `Making the video… ${Math.round(progress * 100)}%` : 'Download talking video'}
        </button>
      </div>
      <p className="voice-hint">The lips read the sound itself, so the mouth shapes each word. The video has the voice in it, ready to share.</p>
      {note ? <p className="describe-note" role="status">{note}</p> : null}
    </div>
  );
}

function DescribeBox({ name, onPerson }: { name: string; onPerson: (person: PersonDefinition) => void }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const submit = async () => {
    const description = text.trim();
    if (!description || busy) return;
    setBusy(true);
    setNote('');
    try {
      const res = await fetch('api/describe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ description, name }) });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.person) onPerson(data.person as PersonDefinition);
      else setNote(res.status === 404 ? 'Describing needs the site’s server.' : (data?.error ?? 'That didn’t work. Try again.'));
    } catch {
      setNote('Couldn’t reach the server.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="describe-box" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <label htmlFor="describe-input">Describe someone</label>
      <div className="describe-row">
        <input id="describe-input" value={text} maxLength={300} onChange={(e) => setText(e.currentTarget.value)}
          placeholder="A grandmother with gray locs and round glasses" />
        <button type="submit" className="pill" disabled={busy || !text.trim()}>{busy ? 'Making…' : 'Make'}</button>
      </div>
      {note ? <p className="describe-note" role="status">{note}</p> : null}
    </form>
  );
}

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

const portraitChoices: Choice<'classic' | Portrait['preset']>[] = [
  { value: 'classic', label: 'Classic', hint: 'Original face proportions' },
  ...(Object.keys(PORTRAITS) as PortraitPreset[]).map(key => ({
    value: key as Portrait['preset'], label: key.charAt(0).toUpperCase() + key.slice(1), hint: `A ${key} face shape`,
  })),
];
const portraitSamples = new Map(portraitChoices.map(({value}) => {
  const base = getPerson('hirut')!;
  const definition = value === 'classic' ? base : { ...base, face: { ...base.face, portrait: { preset: value } } };
  const sample: PersonDefinition = {
    ...definition, hair: { style: 'none', color: '#47352c' }, skin: '#976448',
    face: { ...definition.face, facialHair: 'none', freckles: false }, accessories: [],
    outfit: {style: 'tee', color: '#66776b'},
  };
  return [value, renderPersonSvg(sample, { reducedMotion: true, idPrefix: `face-sample-${value}-` })];
}));

function FacePanel({ person, edit }: { person: PersonDefinition; edit: Edit }) {
  const face = person.face ?? {};
  const set = <K extends keyof NonNullable<PersonDefinition['face']>>(key: K, value: NonNullable<PersonDefinition['face']>[K] | undefined) =>
    edit((d) => {
      const next = { ...d.face, [key]: value };
      if (value === undefined) delete next[key];
      if (Object.keys(next).length) d.face = next;
      else delete d.face;
    });
  const [previewSize, setPreviewSize] = useState('96');
  const makeup = face.makeup ?? {};
  const setMakeup = <K extends keyof NonNullable<typeof face.makeup>>(key: K, value: NonNullable<typeof face.makeup>[K] | undefined) => {
    const next = { ...makeup, [key]: value };
    if (value === undefined) delete next[key];
    set('makeup', Object.keys(next).length ? next : undefined);
  };
  const portrait = face.portrait;
  const featureLabels: Record<PortraitFeature, string> = {
    width: 'Face width', jaw: 'Jaw angle', spacing: 'Eye spacing', lids: 'Lid opening', bridge: 'Nose width', lips: 'Lip fullness',
  };
  const beard = person.age !== 'child' && face.facialHair !== undefined && face.facialHair !== 'none';
  return (
    <div className="people-rows">
      <div className="people-row">
        <span className="people-row-label">Face shape</span>
        <RadioGroup label="Face shape" value={portrait ? portraitPreset(portrait.preset) : 'classic'} options={portraitChoices}
          onChange={value => {
            if (value !== (portrait ? portraitPreset(portrait.preset) : 'classic')) set('portrait', value === 'classic' ? undefined : {preset: value});
          }}
          className="portrait-presets" itemClassName="portrait-preset"
          render={option => <><span aria-hidden="true" dangerouslySetInnerHTML={{ __html: portraitSamples.get(option.value)! }} />{option.label}</>}
        />
        {!portrait && <button className="pill" onClick={() => set('portrait', asPortrait(person).face!.portrait)}>Use suggested portrait</button>}
      </div>
      {portrait && <div className="portrait-controls">
        {PORTRAIT_FEATURES.map(key => {
          const value = portrait.adjust?.[key] ?? PORTRAITS[portraitPreset(portrait.preset)][key];
          return <div className="portrait-slider" key={key}>
            <label htmlFor={`feature-${key}`}>{featureLabels[key]}</label>
            <input id={`feature-${key}`} type="range" min="-1" max="1" step=".01" value={value} onChange={event =>
              set('portrait', { ...portrait, adjust: { ...portrait.adjust, [key]: Number(event.target.value) } })} />
            <button disabled={portrait.adjust?.[key] === undefined} aria-label={`Reset ${featureLabels[key]}`} onClick={() => {
              const adjust = { ...portrait.adjust };
              delete adjust[key];
              set('portrait', { ...portrait, adjust });
            }}>Reset</button>
          </div>;
        })}
        {Object.keys(portrait.adjust ?? {}).length > 0 && (
          <button className="pill" onClick={() => set('portrait', { preset: portrait.preset })}>
            Restore the {portraitPreset(portrait.preset)} shape
          </button>
        )}
        <PillRow label="Preview size" options={['32', '96', '256']} value={previewSize} onChange={setPreviewSize} />
        <div className="portrait-angles">
          {[0, .55].map(yaw => <figure key={yaw}>
            <PersonAvatar definition={person} yaw={yaw} still size={Number(previewSize)} label="" />
            <figcaption>{yaw ? 'Three-quarter' : 'Front'}</figcaption>
          </figure>)}
        </div>
      </div>}
      <div className="people-row">
        <span className="people-row-label">Iris color</span>
        <MiniSwatches label="Iris color" colors={['#835e40','#4f382c','#74805c','#768b99','#a07843']} value={face.irisColor ?? '#835e40'} onPick={value => set('irisColor', value)} />
        {face.irisColor && <button className="pill" onClick={() => set('irisColor', undefined)}>Reset</button>}
      </div>
      <PillRow label="Age" options={AGES} value={person.age ?? 'adult'} onChange={(v) => edit((d) => {
        if (v === 'adult') delete d.age;
        else d.age = v;
      })} />
      <PillRow label="Eyes" options={EYE_SHAPES} value={face.eyeShape ?? 'almond'} onChange={(v) => set('eyeShape', v === 'almond' ? undefined : v)} />
      <PillRow label="Lips" options={LIP_SHAPES} value={face.lips ?? 'medium'} onChange={(v) => set('lips', v === 'medium' ? undefined : v)} />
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
          {(['moles', 'vitiligo', 'dimples'] as const).map((key) => (
            <span className="people-switch" key={key}>
              <Toggle on={!!face[key]} label={nameOf(key)} onChange={(on) => set(key, on || undefined)} />
              {nameOf(key)}
            </span>
          ))}
        </div>
      </div>
      <div className="people-row">
        <span className="people-row-label">Makeup</span>
        <div className="people-toggles">
          <span className="people-switch">
            <Toggle on={!!makeup.eyeliner} label="Eyeliner" onChange={(on) => setMakeup('eyeliner', on || undefined)} />
            Eyeliner
          </span>
        </div>
      </div>
      {(['lipstick', 'eyeshadow', 'blush'] as const).map((key) => (
        <div className="people-row" key={key}>
          <span className="people-row-label">{nameOf(key)}</span>
          <MiniSwatches label={nameOf(key)} colors={MAKEUP_COLORS[key]} value={makeup[key] ?? ''} onPick={(c) => setMakeup(key, c)} />
          {makeup[key] ? <button type="button" className="pill" onClick={() => setMakeup(key, undefined)}>None</button> : null}
        </div>
      ))}
    </div>
  );
}

const MAKEUP_COLORS = {
  lipstick: ['#b3263e', '#d94f5c', '#8e2c48', '#c76b5f', '#7a3b2e', '#e07a8a'],
  eyeshadow: ['#8a6d9e', '#5b7fa8', '#b88a5a', '#6b8f6b', '#c98aa0', '#4a4a58'],
  blush: ['#e77a6f', '#e88aa5', '#d98a5e', '#c96b6b'],
};

function OutfitPanel({ person, edit }: { person: PersonDefinition; edit: Edit }) {
  const everyday = OUTFIT_STYLES.filter((s) => !TRADITIONAL.includes(s));
  const variant = (style: OutfitStyle) => ({ ...person, outfit: { ...person.outfit, style } });
  const traditional = TRADITIONAL.includes(person.outfit.style);
  const pick = (style: OutfitStyle) =>
    edit((d) => {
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
          <MiniSwatches label="Hat color" colors={CLOTH} value={colorOf(hat) ?? ACCESSORY_COLORS[hat]} onPick={(c) => recolor(HATS, c)} />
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
      <h3 className="people-subhead">Ears</h3>
      <span className="people-switch">
        <Toggle on={has('earrings')} label="Earrings" onChange={(on) => wear(['earrings'], on ? 'earrings' : 'none')} />
        Earrings
      </span>
      <span className="people-switch">
        <Toggle on={has('hearing-aids')} label="Hearing aids" onChange={(on) => wear(['hearing-aids'], on ? 'hearing-aids' : 'none')} />
        Hearing aids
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

function FinishGlyph({ material }: { material: PersonMaterial }): ReactNode {
  if (material !== 'paper') return <Face material={material} />;
  return (
    <svg className="face-glyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="m4 10 8-5 8 5-8 5Z" fill="currentColor" />
      <path d="m4 13 8 5 8-5m-16 3 8 5 8-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

function fullHex(c: string): string {
  return /^#[0-9a-f]{3}$/i.test(c) ? `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}` : c;
}

