import { useEffect, useState, type ReactNode } from 'react';
import {
  ArrowDown01Icon,
  ArrowUp02Icon,
  ArrowUpRight01Icon,
  Cancel01Icon,
  Copy01Icon,
  FlashIcon,
  GithubIcon,
  Globe02Icon,
  HashtagIcon,
  Layers01Icon,
  MagicWand01Icon,
  Menu01Icon,
  Moon02Icon,
  NpmIcon,
  PlayIcon,
  Search01Icon,
  SmartPhone01Icon,
  SourceCodeIcon,
  SparklesIcon,
  Sun03Icon,
  Tick02Icon,
  Video01Icon,
  ViewIcon,
} from '@hugeicons/core-free-icons';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';
import { copyText } from '../studio/files';
import { href, type Route } from './router';

export const NPM = 'https://www.npmjs.com/package/amsal-avatars';
export const REPO = 'https://github.com/kaleabcodes/amsal-avatars';

/**
 * The Amsal mark: a face that is also a lowercase "a" (the head is the bowl, the pill is the
 * stem), lime on an ink tile so it reads on light and dark backgrounds alike.
 */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="18" fill="#0b0b0c" />
      {/* A faint edge so the tile still reads on dark backgrounds. */}
      <rect x="1" y="1" width="62" height="62" rx="17" fill="none" stroke="#fff" strokeOpacity="0.14" strokeWidth="2" />
      <rect x="38" y="16" width="11" height="34" rx="5.5" fill="var(--lime, #d4ff3a)" />
      <circle cx="28" cy="34" r="16" fill="var(--lime, #d4ff3a)" />
      <ellipse cx="22.5" cy="31" rx="2.6" ry="3.6" fill="#0b0b0c" />
      <ellipse cx="32.5" cy="31" rx="2.6" ry="3.6" fill="#0b0b0c" />
      <path d="M20.5 38.5c2 2.6 4.6 3.9 7.5 3.9s5.5-1.3 7.5-3.9" fill="none" stroke="#0b0b0c" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Brand({ to = 'home' as Route }: { to?: Route }) {
  return (
    <a className="brand-link" href={href(to)} aria-label="Amsal home">
      <Logo size={32} />
      <span>amsal</span>
    </a>
  );
}

export type GlyphName = 'arrow' | 'play' | 'copy' | 'check' | 'github' | 'npm' | 'sun' | 'moon' | 'menu' | 'close' | 'spark' | 'layers' | 'code' | 'film' | 'eye' | 'bolt' | 'wand' | 'globe' | 'phone' | 'search' | 'chevron' | 'hash' | 'up';

/** The site's icons, from Hugeicons. */
const GLYPHS: Record<GlyphName, IconSvgElement> = {
  arrow: ArrowUpRight01Icon,
  play: PlayIcon,
  copy: Copy01Icon,
  check: Tick02Icon,
  github: GithubIcon,
  npm: NpmIcon,
  sun: Sun03Icon,
  moon: Moon02Icon,
  menu: Menu01Icon,
  close: Cancel01Icon,
  spark: SparklesIcon,
  layers: Layers01Icon,
  code: SourceCodeIcon,
  film: Video01Icon,
  eye: ViewIcon,
  bolt: FlashIcon,
  wand: MagicWand01Icon,
  globe: Globe02Icon,
  phone: SmartPhone01Icon,
  search: Search01Icon,
  chevron: ArrowDown01Icon,
  hash: HashtagIcon,
  up: ArrowUp02Icon,
};

export function Glyph({ name, size = 18 }: { name: GlyphName; size?: number }) {
  return <HugeiconsIcon className="glyph" icon={GLYPHS[name]} size={size} strokeWidth={1.7} color="currentColor" aria-hidden="true" focusable="false" />;
}

/* ------------------------------------------------------------------ code */

const KEYWORDS = /^(import|from|export|const|let|function|return|type|default|async|await|new|if|else|use client)$/;

/** Just enough highlighting to read: strings, comments, keywords, tags and attributes. */
function highlight(code: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\/\/[^\n]*|<!--[\s\S]*?-->)|('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`[^`]*`)|(<\/?[A-Za-z][\w.-]*|\/?>)|\b([A-Za-z_$][\w$-]*)(?==)|\b([A-Za-z_$][\w$]*)\b|(\$ |^\s*(?:npm|pnpm|yarn|bun|npx)\b)/gm;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(code))) {
    if (m.index > last) out.push(code.slice(last, m.index));
    const [text, comment, str, tag, attr, word, shell] = m;
    const cls = comment ? 't-c' : str ? 't-s' : tag ? 't-t' : attr ? 't-a' : shell ? 't-k' : word && KEYWORDS.test(word) ? 't-k' : word && /^[A-Z]/.test(word) ? 't-y' : null;
    out.push(cls ? <span key={i++} className={cls}>{text}</span> : text);
    last = m.index + text.length;
  }
  if (last < code.length) out.push(code.slice(last));
  return out;
}

export function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="copy-btn"
      aria-label={done ? 'Copied' : `${label} to clipboard`}
      onClick={async () => {
        if (await copyText(text)) {
          setDone(true);
          window.setTimeout(() => setDone(false), 1500);
        }
      }}
    >
      <Glyph name={done ? 'check' : 'copy'} size={15} />
      <span>{done ? 'Copied' : label}</span>
    </button>
  );
}

export function CodeBlock({ code, file, lang, compact }: { code: string; file?: string; lang?: string; compact?: boolean }) {
  return (
    <figure className={compact ? 'code code-compact' : 'code'}>
      {file || lang ? (
        <figcaption>
          <span className="code-dots" aria-hidden="true"><i /><i /><i /></span>
          <span className="code-file">{file ?? lang}</span>
          <CopyButton text={code} />
        </figcaption>
      ) : null}
      <pre tabIndex={0}>
        <code>{highlight(code)}</code>
      </pre>
      {!file && !lang ? <CopyButton text={code} /> : null}
    </figure>
  );
}

/* ------------------------------------------------------------------ install */

export type PackageManager = 'npm' | 'pnpm' | 'yarn' | 'bun';
const MANAGERS: readonly PackageManager[] = ['npm', 'pnpm', 'yarn', 'bun'];
const ADD: Record<PackageManager, string> = { npm: 'install', pnpm: 'add', yarn: 'add', bun: 'add' };
const PM_KEY = 'amsal:package-manager';
const PM_EVENT = 'amsal:package-manager';

function storedManager(): PackageManager {
  try {
    const v = localStorage.getItem(PM_KEY);
    return (MANAGERS as readonly string[]).includes(v ?? '') ? (v as PackageManager) : 'npm';
  } catch {
    return 'npm';
  }
}

/**
 * The install line as one terminal card: package-manager tabs and a copy button in the title
 * bar, the command below. The choice is remembered and shared by every install box on the site.
 */
export function InstallCommand({ packages = 'amsal-avatars' }: { packages?: string }) {
  const [pm, setPm] = useState<PackageManager>(storedManager);
  useEffect(() => {
    const sync = () => setPm(storedManager());
    window.addEventListener(PM_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(PM_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  const choose = (next: PackageManager) => {
    setPm(next);
    try {
      localStorage.setItem(PM_KEY, next);
    } catch {
      // Private mode: the choice just isn't remembered.
    }
    window.dispatchEvent(new Event(PM_EVENT));
  };
  const command = `${pm} ${ADD[pm]} ${packages}`;

  return (
    <div className="pm">
      <div className="pm-head">
        <span className="pm-icon" aria-hidden="true">
          <Glyph name="code" size={15} />
        </span>
        <div className="pm-tabs" role="tablist" aria-label="Package manager">
          {MANAGERS.map((m, i) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={m === pm}
              tabIndex={m === pm ? 0 : -1}
              className={m === pm ? 'pm-tab is-on' : 'pm-tab'}
              onClick={() => choose(m)}
              onKeyDown={(e) => {
                const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
                if (!step) return;
                e.preventDefault();
                const n = (i + step + MANAGERS.length) % MANAGERS.length;
                choose(MANAGERS[n]);
                (e.currentTarget.parentElement?.children[n] as HTMLElement | undefined)?.focus();
              }}
            >
              {m}
            </button>
          ))}
        </div>
        <CopyButton text={command} />
      </div>
      <div className="pm-body" role="tabpanel">
        <span className="pm-prompt" aria-hidden="true">$</span>
        <code>
          <span className="pm-bin">{pm}</span> {ADD[pm]} <span className="pm-pkg">{packages}</span>
        </code>
      </div>
    </div>
  );
}

/** A one-line shell command with a copy button, e.g. the install line. */
export function Command({ command }: { command: string }) {
  return (
    <div className="command">
      <span className="command-prompt" aria-hidden="true">$</span>
      <code>{command}</code>
      <CopyButton text={command} />
    </div>
  );
}

/* ------------------------------------------------------------------ tabs */

export function Tabs<T extends string>({ label, value, options, onChange, className = '' }: { label: string; value: T; options: readonly { value: T; label: string }[]; onChange: (v: T) => void; className?: string }) {
  return (
    <div className={`seg ${className}`} role="tablist" aria-label={label}>
      {options.map((o, i) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={o.value === value}
          tabIndex={o.value === value ? 0 : -1}
          className={o.value === value ? 'seg-item is-on' : 'seg-item'}
          onClick={() => onChange(o.value)}
          onKeyDown={(e) => {
            const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
            if (!step) return;
            e.preventDefault();
            const next = options[(i + step + options.length) % options.length];
            onChange(next.value);
            (e.currentTarget.parentElement?.children[(i + step + options.length) % options.length] as HTMLElement | undefined)?.focus();
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
