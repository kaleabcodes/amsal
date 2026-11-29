import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { renderPersonSvg, type PersonDefinition } from '../src/core';
import { getPerson } from '../src/examples';

export const ogSize = { width: 1200, height: 630 };

const LOGO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="18" fill="#161618"/><rect x="38" y="16" width="11" height="34" rx="5.5" fill="#d4ff3a"/><circle cx="28" cy="34" r="16" fill="#d4ff3a"/><ellipse cx="22.5" cy="31" rx="2.6" ry="3.6" fill="#0b0b0c"/><ellipse cx="32.5" cy="31" rx="2.6" ry="3.6" fill="#0b0b0c"/><path d="M20.5 38.5c2 2.6 4.6 3.9 7.5 3.9s5.5-1.3 7.5-3.9" fill="none" stroke="#0b0b0c" stroke-width="3" stroke-linecap="round"/></svg>`;

function dressed(id: string, style: PersonDefinition['outfit']['style'], color: string, accent?: string): PersonDefinition {
  const p = getPerson(id)!;
  return { ...p, outfit: { style, color, ...(accent ? { accent } : {}) } };
}

const CAST: [PersonDefinition, string][] = [
  [dressed('selam', 'habesha-kemis', '#f4efe3'), '#f08a2c'],
  [dressed('abebe', 'jano', '#f4efe3'), '#2f6fae'],
  [dressed('makeda', 'zuria', '#f4efe3', '#2f8f5a'), '#d4ff3a'],
  [dressed('tesfaye', 'kaba', '#5c1f33'), '#e9c46a'],
  [dressed('almaz', 'netela', '#efe8d8'), '#e76f51'],
];

const svgUrl = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

const font = (file: string) => readFile(join(process.cwd(), 'node_modules/geist/dist/fonts/geist-sans', file));

export async function ogImage({ kicker, lines, accent }: { kicker: string; lines: [string, string]; accent: string }) {
  const [bold, medium] = await Promise.all([font('Geist-Bold.ttf'), font('Geist-Medium.ttf')]);
  const faces = CAST.map(([person, bg], i) => ({
    bg,
    src: svgUrl(renderPersonSvg(person, { mood: 'excited', size: 256, time: 0, reducedMotion: true, idPrefix: `og${i}-` })),
  }));
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', background: '#0a0a0b', color: '#f4f4f0', padding: '64px 72px', fontFamily: 'Geist' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <img src={svgUrl(LOGO)} width={52} height={52} alt="" />
          <div style={{ fontSize: 38, fontWeight: 700, letterSpacing: -1.5 }}>amsal</div>
          <div style={{ marginLeft: 'auto', fontSize: 26, fontWeight: 500, color: '#a1a19a' }}>amsal.kaleabcodes.dev</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 48, fontSize: 72, fontWeight: 700, letterSpacing: -3.5, lineHeight: 1.04 }}>
          <div style={{ display: 'flex' }}>{lines[0]}</div>
          <div style={{ display: 'flex' }}>
            {lines[1]}&nbsp;<span style={{ color: '#d4ff3a' }}>{accent}</span>
          </div>
        </div>
        <div style={{ display: 'flex', marginTop: 20, fontSize: 28, fontWeight: 500, color: '#a1a19a' }}>Open source · React · Next.js · React Native</div>
        <div style={{ display: 'flex', alignItems: 'center', marginTop: 'auto', gap: 20 }}>
          {faces.map((f, i) => (
            <div key={i} style={{ display: 'flex', width: 128, height: 128, borderRadius: 64, background: f.bg, overflow: 'hidden' }}>
              <img src={f.src} width={128} height={128} alt="" />
            </div>
          ))}
          <div style={{ display: 'flex', marginLeft: 'auto', fontSize: 26, fontWeight: 700, color: '#0a0a0b', background: '#d4ff3a', padding: '12px 26px', borderRadius: 999 }}>{kicker}</div>
        </div>
      </div>
    ),
    {
      ...ogSize,
      fonts: [
        { name: 'Geist', data: bold, weight: 700, style: 'normal' },
        { name: 'Geist', data: medium, weight: 500, style: 'normal' },
      ],
    },
  );
}
