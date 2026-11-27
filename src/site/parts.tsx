import { useState, type ReactNode } from 'react';
import { copyText } from '../studio/files';
import { href, type Route } from './router';

export const REPO = 'https://github.com/kaleabcodes/amsal';
export const NPM = 'https://www.npmjs.com/package/amsal-avatars';

/** The mark: a face in a lime disc, its smile the same arc as the ring around it. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <circle cx="16" cy="16" r="15" fill="var(--lime)" />
      <circle cx="11.6" cy="13.6" r="2" fill="#0b0b0c" />
      <circle cx="20.4" cy="13.6" r="2" fill="#0b0b0c" />
      <path d="M10.2 19.2c1.4 2.3 3.4 3.4 5.8 3.4s4.4-1.1 5.8-3.4" fill="none" stroke="#0b0b0c" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function Brand({ to = 'home' as Route }: { to?: Route }) {
  return (
    <a className="brand-link" href={href(to)} aria-label="Amsal home">
      <Logo />
      <span>amsal</span>
    </a>
  );
}

export type GlyphName = 'arrow' | 'play' | 'copy' | 'check' | 'github' | 'npm' | 'sun' | 'moon' | 'menu' | 'close' | 'spark' | 'layers' | 'code' | 'film' | 'eye' | 'bolt' | 'wand' | 'globe' | 'phone';

export function Glyph({ name, size = 18 }: { name: GlyphName; size?: number }) {
  const paths: Record<GlyphName, ReactNode> = {
    arrow: <path d="M7 17 17 7m0 0H8.5M17 7v8.5" />,
    play: <path d="M8 5.5v13l10.5-6.5Z" />,
    copy: (
      <>
        <rect x="8" y="8" width="11" height="11" rx="2.5" />
        <path d="M5 15V6.5A1.5 1.5 0 0 1 6.5 5H15" />
      </>
    ),
    check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
    github: (
      <path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" />
    ),
    npm: <path d="M4 5h16v14H12V9H8v10H4Z" />,
    sun: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
      </>
    ),
    moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />,
    menu: <path d="M4 7h16M4 12h16M4 17h16" />,
    close: <path d="M6 6l12 12M18 6 6 18" />,
    spark: <path d="M12 3.5 13.9 10 20.5 12l-6.6 2L12 20.5 10.1 14 3.5 12l6.6-2Z" />,
    layers: <path d="m12 4 8.5 4.5L12 13 3.5 8.5Zm-8.5 8L12 16.5l8.5-4.5M3.5 15.5 12 20l8.5-4.5" />,
    code: <path d="m8.5 7-5 5 5 5m7-10 5 5-5 5M13.5 4.5l-3 15" />,
    film: (
      <>
        <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
        <path d="M8 5v14M16 5v14M3.5 9.5H8M3.5 14.5H8M16 9.5h4.5M16 14.5h4.5" />
      </>
    ),
    eye: (
      <>
        <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
        <circle cx="12" cy="12" r="2.5" />
      </>
    ),
    bolt: <path d="M13 2.5 4.5 13.5H12l-1 8 8.5-11H12Z" />,
    wand: <path d="m4 20 11-11m-2-2 2 2M17 3v3m-1.5-1.5h3M20 9v2m-1-1h2M11 3v2m-1-1h2" />,
    globe: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5Z" />
      </>
    ),
    phone: (
      <>
        <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
        <path d="M10.5 18.5h3" />
      </>
    ),
  };
  return (
    <svg className="glyph" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {paths[name]}
    </svg>
  );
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
