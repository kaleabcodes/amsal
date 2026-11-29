/** Ready-to-paste code that shows the person being edited, for each place the package runs. */
import type { AvatarMood, AvatarState, PersonDefinition, PersonMaterial } from '../core';

export type SnippetTarget = 'react' | 'next' | 'native' | 'html';

export interface Snippet {
  /** The install command. */
  install: string;
  /** The file to create, and what goes in it. */
  file: string;
  code: string;
  /** One line on anything to know. */
  note?: string;
}

export interface Look {
  state: AvatarState;
  mood: AvatarMood;
  material: PersonMaterial;
  /** Eyes follow the pointer. Default true. */
  follow?: boolean;
}

/** The definition as an indented object literal, continuing at `indent`. */
const literal = (person: PersonDefinition, indent = '') => JSON.stringify(person, null, 2).replace(/\n/g, `\n${indent}`);

/** Props beyond the defaults, in JSX. */
function props(look: Look, native: boolean): string {
  const out: string[] = [];
  if (look.state !== 'idle') out.push(`state="${look.state}"`);
  if (look.mood !== 'neutral') out.push(`mood="${look.mood}"`);
  if (!native && look.material !== 'flat') out.push(`material="${look.material}"`);
  return out.map((p) => ` ${p}`).join('');
}

/** For an HTML attribute in single quotes. */
const attr = (text: string) => text.replace(/&/g, '&amp;').replace(/'/g, '&#39;').replace(/</g, '&lt;');

/**
 * A name for the person usable as a JS identifier, from their display name ("Makeda" → makeda,
 * "Ama Lee" → amaLee), so code reads naturally whatever their id is. Falls back to the id, then
 * to "person".
 */
function identifier(person: PersonDefinition): string {
  const camel = (text: string) => {
    const words = text.normalize('NFD').replace(/[^a-zA-Z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
    return words.map((w, i) => (i ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w.toLowerCase())).join('');
  };
  for (const name of [camel(person.name), camel(person.id)]) {
    if (/^[a-z_$][\w$]*$/i.test(name)) return name;
  }
  return 'person';
}

export function snippet(target: SnippetTarget, person: PersonDefinition, look: Look): Snippet {
  const name = identifier(person);
  switch (target) {
    case 'react':
      return {
        install: 'npm install amsal-avatars',
        file: `${name}Avatar.tsx`,
        code:
          `import { PersonAvatar } from 'amsal-avatars/react';\n` +
          `import type { PersonDefinition } from 'amsal-avatars';\n\n` +
          `const ${name}: PersonDefinition = ${literal(person)};\n\n` +
          `export function ${name.charAt(0).toUpperCase() + name.slice(1)}Avatar() {\n` +
          `  return <PersonAvatar definition={${name}}${props(look, false)}${look.follow === false ? '' : ' followPointer'} size={160} />;\n` +
          `}\n`,
      };
    case 'next':
      return {
        install: 'npm install amsal-avatars',
        file: `app/components/${name}-avatar.tsx`,
        code:
          `'use client';\n\n` +
          `import { PersonAvatar } from 'amsal-avatars/react';\n` +
          `import type { PersonDefinition } from 'amsal-avatars';\n\n` +
          `const ${name}: PersonDefinition = ${literal(person)};\n\n` +
          `export function ${name.charAt(0).toUpperCase() + name.slice(1)}Avatar() {\n` +
          `  return <PersonAvatar definition={${name}}${props(look, false)}${look.follow === false ? '' : ' followPointer'} size={160} />;\n` +
          `}\n`,
        note: 'Use it from any page, server components included. The server sends a still picture and it starts moving once the page loads.',
      };
    case 'native':
      return {
        install: 'npx expo install amsal-avatars react-native-svg',
        file: `${name.charAt(0).toUpperCase() + name.slice(1)}Avatar.tsx`,
        code:
          `import { PersonAvatar, type PersonDefinition } from 'amsal-avatars/native';\n\n` +
          `const ${name}: PersonDefinition = ${literal(person)};\n\n` +
          `export function ${name.charAt(0).toUpperCase() + name.slice(1)}Avatar() {\n` +
          `  return <PersonAvatar definition={${name}}${props(look, true)} size={120} />;\n` +
          `}\n`,
        note:
          (look.material !== 'flat' ? `The ${look.material} finish is web-only, so phones draw it flat. ` : '') +
          'Not on Expo? Use npm install amsal-avatars react-native-svg, then pod install for iOS. To follow the finger, add followTouch and wrap the screen in <TouchGazeArea>.',
      };
    case 'html': {
      const extra = [
        look.state !== 'idle' ? ` state="${look.state}"` : '',
        look.mood !== 'neutral' ? ` mood="${look.mood}"` : '',
        look.material !== 'flat' ? ` material="${look.material}"` : '',
      ].join('');
      return {
        install: 'No install: the script loads it.',
        file: 'index.html',
        code:
          `<script type="module" src="https://unpkg.com/amsal-avatars/lib/element.js"></script>\n\n` +
          `<amsal-person${extra}${look.follow === false ? '' : ' follow-pointer'} style="width: 160px"\n` +
          `  person='${attr(JSON.stringify(person))}'></amsal-person>\n`,
        note: 'Works in any page, WordPress and Vue, Svelte or Angular templates too. Or keep the JSON in a file and use src="/avatars/' + person.id + '.json".',
      };
    }
  }
}
