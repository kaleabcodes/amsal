<div align="center">

<a href="https://amsal.kaleabcodes.dev">
  <img src="https://amsal.kaleabcodes.dev/readme/banner.jpg" alt="Amsal: animated, customizable avatars for React, Next.js, React Native and the web" width="100%" />
</a>

<h3>Faces that feel alive.</h3>

<p>Animated, customizable people that blink, follow the cursor, think, talk and react.<br />48 ready-made avatars, 12 states, 14 moods, and an AI-ready voice. Pure SVG, zero dependencies.</p>

<p>
  <a href="https://www.npmjs.com/package/amsal-avatars"><img src="https://img.shields.io/npm/v/amsal-avatars?style=flat-square&color=d4ff3a&labelColor=0a0a0b&label=npm" alt="npm version" /></a>
  <a href="https://www.npmjs.com/package/amsal-avatars"><img src="https://img.shields.io/npm/dm/amsal-avatars?style=flat-square&color=d4ff3a&labelColor=0a0a0b" alt="npm downloads" /></a>
  <img src="https://img.shields.io/badge/types-TypeScript-d4ff3a?style=flat-square&labelColor=0a0a0b" alt="TypeScript" />
  <img src="https://img.shields.io/badge/dependencies-0-d4ff3a?style=flat-square&labelColor=0a0a0b" alt="Zero dependencies" />
  <a href="https://github.com/kaleabcodes/amsal-avatars/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-d4ff3a?style=flat-square&labelColor=0a0a0b" alt="MIT license" /></a>
  <a href="https://github.com/kaleabcodes/amsal-avatars"><img src="https://img.shields.io/github/stars/kaleabcodes/amsal-avatars?style=flat-square&color=d4ff3a&labelColor=0a0a0b" alt="GitHub stars" /></a>
</p>

<p>
  <a href="https://amsal.kaleabcodes.dev"><b>Website</b></a>
  &nbsp;·&nbsp;
  <a href="https://amsal.kaleabcodes.dev/docs"><b>Documentation</b></a>
  &nbsp;·&nbsp;
  <a href="https://amsal.kaleabcodes.dev/studio"><b>Studio</b></a>
  &nbsp;·&nbsp;
  <a href="https://amsal.kaleabcodes.dev/#assistant"><b>AI demo</b></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/kaleabcodes/amsal-avatars"><b>GitHub</b></a>
</p>

</div>

<br />

## Why Amsal

<table>
  <tr>
    <td width="33%" valign="top">
      <h4>👀 Eyes that follow</h4>
      One prop and they track the mouse, pen or finger anywhere on the page, or look wherever you point them.
    </td>
    <td width="33%" valign="top">
      <h4>🎭 States for every moment</h4>
      Thinking while your AI answers, working while it uploads, speaking, listening, done when it ships.
    </td>
    <td width="33%" valign="top">
      <h4>🤖 A face for your AI</h4>
      Connect any model. The avatar picks its own mood and talks with lips that follow the voice.
    </td>
  </tr>
  <tr>
    <td width="33%" valign="top">
      <h4>⚡ Every platform</h4>
      React, Next.js (server-rendered), React Native, a web component for plain HTML, and vanilla JS.
    </td>
    <td width="33%" valign="top">
      <h4>🧩 Typed, validated JSON</h4>
      A person is a small JSON definition. <code>definePerson</code> types it, <code>validatePerson</code> checks it.
    </td>
    <td width="33%" valign="top">
      <h4>🎬 Export anywhere</h4>
      The studio exports SVG, animated GIF, MP4 or WebM video, and Lottie for Flutter and native apps.
    </td>
  </tr>
</table>

## Installation

```sh
npm install amsal-avatars
```

<sub>Also works with <code>pnpm add</code>, <code>yarn add</code> and <code>bun add</code>. React, React Native and react-native-svg are optional peer dependencies: install only what your app uses.</sub>

## AI skill for Codex

Install the [Amsal skill](public/skills/amsal-avatars/SKILL.md) in your project as `.agents/skills/amsal-avatars/SKILL.md`. Then ask Codex: `Use $amsal-avatars to add Hirut to my save form and animate her while it saves.` The [AI skill guide](https://amsal.kaleabcodes.dev/docs#ai-skill) includes a copyable install command.

## Quick start

```tsx
import { PersonAvatar } from 'amsal-avatars/react';
import { getPerson } from 'amsal-avatars/examples';

export function Greeter() {
  return (
    <PersonAvatar
      definition={getPerson('selam')!}
      state="speaking"
      mood="happy"
      followPointer
      size={160}
    />
  );
}
```

That's it: Selam blinks, breathes, follows the cursor and talks. Design your own person in the [Studio](https://amsal.kaleabcodes.dev/studio) and paste the code it gives you.

## Frameworks

<details>
<summary><b>Next.js</b></summary>

<br />

`amsal-avatars/react` is marked `'use client'`, so you can use it straight from server components. On the server it renders a still SVG; the person starts moving once the page hydrates, with no layout shift.

```tsx
// app/page.tsx
import { PersonAvatar } from 'amsal-avatars/react';
import { getPerson } from 'amsal-avatars/examples';

export default function Page() {
  return <PersonAvatar definition={getPerson('selam')!} state="speaking" followPointer size={200} />;
}
```

</details>

<details>
<summary><b>React Native</b></summary>

<br />

Uses react-native-svg. Works with Expo and bare React Native on iOS and Android.

```sh
npx expo install amsal-avatars react-native-svg
```

```tsx
import { PersonAvatar, TouchGazeArea } from 'amsal-avatars/native';
import { getPerson } from 'amsal-avatars/examples';

export default function App() {
  return (
    <TouchGazeArea style={{ flex: 1 }}>
      <PersonAvatar definition={getPerson('kai')!} state="thinking" followTouch size={120} />
    </TouchGazeArea>
  );
}
```

The `porcelain` and `paper` finishes are web-only; phones draw them flat.

</details>

<details>
<summary><b>HTML &amp; web component</b></summary>

<br />

No build step. The `<amsal-person>` element works in plain pages, WordPress, and Vue, Svelte or Angular templates.

```html
<script type="module" src="https://unpkg.com/amsal-avatars/lib/element.js"></script>

<!-- One of the cast -->
<amsal-person preset="dawit" state="working" mood="happy" follow-pointer style="width: 160px"></amsal-person>

<!-- Your own, from a JSON file -->
<amsal-person src="/avatars/kai.json"></amsal-person>
```

</details>

<details>
<summary><b>Vanilla JS</b></summary>

<br />

Mount a person into any element and update it later.

```ts
import { mountPerson } from 'amsal-avatars/dom';
import { getPerson } from 'amsal-avatars/examples';

const avatar = mountPerson(document.querySelector('#avatar')!, {
  definition: getPerson('nova')!,
  followPointer: true,
});

avatar.update({ state: 'done', mood: 'excited' });
// later: avatar.destroy();
```

Need a plain image? `renderPersonSvg(definition, options)` from `amsal-avatars` returns an SVG string, on the server, in a worker or at build time.

</details>

## States & moods

<img src="https://amsal.kaleabcodes.dev/readme/moods.jpg" alt="Six avatars in different states and moods: idle and loving, thinking and curious, speaking and excited, surprised and scared, listening and calm, done and proud" width="100%" />

A **state** is what the person is doing; a **mood** is how they feel. They combine freely, and every change eases in smoothly.

| | |
| --- | --- |
| **States** | `idle` `thinking` `working` `waiting` `blocked` `done` `listening` `reading` `speaking` `surprised` `stretching` `sleeping` |
| **Moods** | `neutral` `happy` `sad` `angry` `worried` `curious` `shy` `excited` `surprised` `confused` `calm` `proud` `loving` `scared` |
| **Finishes** | `flat` `porcelain` `paper` |

Try every combination in the [Studio](https://amsal.kaleabcodes.dev/studio).

**Face controls.** For expressions the moods don't cover, set the face muscle by muscle. Each control is 0 to 1, adds to the mood, and uses Apple ARKit's blend-shape names, a common animation standard:

```tsx
<PersonAvatar definition={getPerson('selam')!} mood="happy" expression={{ eyeBlinkRight: 1 }} /> // a happy wink
```

Controls: `browInnerUp` `browDownLeft` `browDownRight` `browOuterUpLeft` `browOuterUpRight` `eyeBlinkLeft` `eyeBlinkRight` `eyeSquintLeft` `eyeSquintRight` `eyeWideLeft` `eyeWideRight` `jawOpen` `mouthSmileLeft` `mouthSmileRight` `mouthFrownLeft` `mouthFrownRight` `mouthPucker`. Pass a function instead of an object to change it every frame without re-rendering.

## Give your AI a face

`useAvatarAssistant` connects an avatar to any chat. It listens while the user types, thinks while the request is out, speaks while the reply streams or is read aloud with lip-sync, and shows the mood the model chose. It never calls a model itself, so it works with any provider.

**1. Ask the model for moods.** Add `MOOD_INSTRUCTIONS` to your system prompt. The model starts each reply with a tag like `[mood:happy]`, and adds another where its feeling changes.

```ts
import { MOOD_INSTRUCTIONS } from 'amsal-avatars/assistant';

const result = streamText({
  model,
  instructions: `You are Selam, a warm, concise assistant.\n\n${MOOD_INSTRUCTIONS}`,
  messages,
});
```

**2. Connect the avatar.**

```tsx
'use client';
import { useChat } from '@ai-sdk/react';
import { getPerson } from 'amsal-avatars/examples';
import { PersonAvatar, useAvatarAssistant, useVoice } from 'amsal-avatars/react';

export default function Chat() {
  const { messages, status } = useChat();
  const voice = useVoice(); // omit for a silent assistant
  const last = messages.at(-1);
  const reply = last?.role === 'assistant' ? last.parts.map((p) => (p.type === 'text' ? p.text : '')).join('') : '';
  const assistant = useAvatarAssistant({ status, reply, voice });

  return <PersonAvatar definition={getPerson('selam')!} {...assistant.avatarProps} />;
  // assistant.text is the reply without its mood tags.
}
```

Replies are read aloud with the browser's voice by default. Pass `speak: (text, signal, mood) => fetch('/api/tts', …)` to use any text-to-speech service, and `speakWhileStreaming: true` to start talking after the first sentence. See it live in the [AI demo](https://amsal.kaleabcodes.dev/#assistant).

**Lips that read the sound.** With any audio, the mouth shapes itself from the sound: the jaw opens on "aa", the lips spread on "ee", round on "oo" and the teeth meet on "s" and "f". It needs no text or timing data, so it works with every voice and language. While speaking, the person also nods on stressed words, raises their brows when the voice rises and blinks at pauses.

**Exact lip shapes.** For the right mouth shape on every sound, return visemes with the audio. Amsal draws the 15 standard shapes (`sil PP FF TH DD kk CH SS nn RR aa E ih oh ou`) and has adapters for common speech services:

```ts
import { visemesFromAzure, visemesFromCharacters, visemesFromWords } from 'amsal-avatars';

speak: async (text, signal) => {
  const { audio, alignment } = await fetchSpeech(text, signal);  // e.g. ElevenLabs with timestamps
  return { audio, visemes: visemesFromCharacters(alignment) };
}
```

**Talk out loud.** `amsal-avatars/live` holds a real voice conversation: the visitor speaks into the microphone, the person answers with lip-sync and stops when interrupted. Your server makes a one-time token, so the API key never reaches the browser.

```ts
import { connectGeminiLive, connectOpenAIRealtime } from 'amsal-avatars/live';

const talk = await connectGeminiLive({
  token: async () => (await (await fetch('/api/live-token', { method: 'POST' })).json()).token,
  voice,                                  // from useVoice()
  onState: setLive,                       // listening, hearing, speaking…
  onTranscript: (role, text) => append(role, text),
});
```

Recipes for Gemini, OpenAI, ElevenLabs, Azure and the free in-browser HeadTTS voice are in the [docs](https://amsal.kaleabcodes.dev/docs#recipes).

## Options

Shared by `<PersonAvatar />` and `mountPerson`. The React component also takes `size`, `className` and `style`.

| Option | Type | Description |
| --- | --- | --- |
| `definition` | `PersonDefinition` | The person to draw. **Required.** |
| `state` | `AvatarState` | What they are doing. Default `idle`. |
| `mood` | `AvatarMood` | How they feel. Default `neutral`. |
| `material` | `'flat' \| 'porcelain' \| 'paper'` | The finish. Default `flat`. |
| `followPointer` | `boolean` | Look at the mouse, pen or finger anywhere on the page. |
| `lookAt` | `{ x, y } \| null` | A fixed look direction, -1 to 1 per axis. Wins over the pointer. |
| `speech` | `number \| () => number` | Voice level 0 to 1 that moves the mouth. Pass a Voice's `level` for lip-sync. |
| `mouth` | `MouthPose \| () => MouthPose` | The mouth's shape while talking. Pass a Voice's `mouth` and the lips read the sound. |
| `reducedMotion` | `boolean \| 'system'` | Force reduced motion on or off. Default follows the system setting. |
| `still` | `boolean` | One fixed pose, no animation. |
| `label` | `string` | Accessible name. Defaults to the person's name; `""` marks it decorative. |

The full list is in the [documentation](https://amsal.kaleabcodes.dev/docs#options).

## Lists and grids

Dozens of live avatars add up on phones. `<AvatarImage>` shows a still image that comes alive while hovered or focused:

```tsx
import { AvatarImage } from 'amsal-avatars/react';

{members.map((m) => <AvatarImage key={m.id} definition={m.avatar} size={48} />)}
```

Live avatars under 80 px also draw with less fine detail on their own.

## Editor support

Person files get autocomplete and checking from the bundled JSON Schema:

```json
{ "$schema": "https://unpkg.com/amsal-avatars/schema/person.schema.json", "version": 1, "kind": "person" }
```

## Package exports

| Import | For |
| --- | --- |
| `amsal-avatars` | Core: `renderPersonSvg`, `personFrame`, `definePerson`, `validatePerson`. No DOM, runs anywhere. |
| `amsal-avatars/react` | `<PersonAvatar />`, `useAvatarAssistant` and `useVoice` for React and Next.js. |
| `amsal-avatars/native` | `<PersonAvatar />` and `<TouchGazeArea>` for React Native. |
| `amsal-avatars/dom` | `mountPerson(element, options)` for any web page or framework. |
| `amsal-avatars/element` | The `<amsal-person>` web component. |
| `amsal-avatars/voice` | `createVoice()`: play or speak audio and measure it for lip-sync. |
| `amsal-avatars/assistant` | `MOOD_INSTRUCTIONS`, `extractMood`, `assistantLook`: AI conversations to avatar states. |
| `amsal-avatars/live` | `connectGeminiLive`, `connectOpenAIRealtime`: spoken conversations with lip-sync. |
| `amsal-avatars/examples` | The 48 ready-made people (`people`, `getPerson`). Separate, so apps that bring their own don't ship them. |

## Your own people

A person is plain JSON. Design one in the [Studio](https://amsal.kaleabcodes.dev/studio), or write it by hand:

```json
{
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
}
```

```ts
import { definePerson } from 'amsal-avatars';
import kai from './kai.json';

const person = definePerson(kai); // checked and typed
```

Every field and value is listed in the [person format](https://amsal.kaleabcodes.dev/docs#contract) docs, and in [`docs/person-contract.md`](https://unpkg.com/amsal-avatars/docs/person-contract.md) inside the package.

For places that can't run JavaScript, the Studio's **Export** menu makes an animated **GIF** (email, chat, READMEs), a **video** (MP4 or WebM) and a **Lottie** file (Flutter and native iOS/Android apps).

## Contributing

Amsal is open source, and contributions are welcome: bug reports, new hairstyles and outfits, docs fixes, ideas. See [CONTRIBUTING.md](https://github.com/kaleabcodes/amsal-avatars/blob/main/CONTRIBUTING.md) to get started, or [open an issue](https://github.com/kaleabcodes/amsal-avatars/issues).

Use Node.js 24 and pnpm 12.

```sh
pnpm install
pnpm dev          # the website and studio at localhost:5173
pnpm test         # renderer, assistant and sharing tests
pnpm typecheck
pnpm build        # the production site
pnpm build:lib    # the npm package, into lib/
```

The AI demo needs `GOOGLE_GENERATIVE_AI_API_KEY` in `.env.local` (see `.env.example`).

## License

[MIT](https://github.com/kaleabcodes/amsal-avatars/blob/main/LICENSE) © 2026 kaleabcodes. Free to use, change and share, in personal and commercial projects.

<div align="center">
<br />
<a href="https://amsal.kaleabcodes.dev"><img src="https://amsal.kaleabcodes.dev/favicon.svg" width="36" alt="Amsal" /></a>
</div>

## Portrait identities

Use `asPortrait(getPerson('hirut')!)` for an authored face, or `asPortrait(personFromId(accountId, displayName))` for a stable account avatar. In Studio, open **Face → Face shape** to choose a preset and tune six facial landmarks. Existing definitions retain their classic appearance.

Run the [portrait recipes](examples/portraits/README.md) to try a team directory, a working save form, matched front and three-quarter studies, and the recognition exercise. See the [person contract](docs/person-contract.md) for the portable JSON settings.

[Android performance measurements](docs/portrait-benchmarks.md) cover one speaking portrait and galleries of twelve and forty-eight avatars.
