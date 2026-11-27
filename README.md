# Amsal

A standalone React editor for customizable human avatars. Choose from 48 people, edit their appearance, choose an expression, and export SVG, an animated GIF, video or Lottie, JSON, or ready-to-paste code.

## Run locally

Use Node.js 24 and pnpm 12.

```sh
pnpm install
pnpm dev
```

Run `pnpm test` for the renderer and sharing tests, `pnpm typecheck` for TypeScript, and `pnpm build` for the production site.

The avatar format is documented in [the person contract](docs/person-contract.md).

## Use the avatars in your app

The editor exports a definition, as JSON or as a typed TypeScript file. The `amsal-avatars` package brings it to life. Wrap JSON in `definePerson(json)` to check it and type it as a `PersonDefinition`. The editor's **Code** tab gives a ready-to-paste snippet for React, Next.js, React Native and plain HTML.

| Import | For |
| --- | --- |
| `amsal-avatars` | Core: `renderPersonSvg`, `personFrame`, `definePerson`, `validatePerson`. No DOM, runs anywhere. |
| `amsal-avatars/dom` | `mountPerson(element, options)` for any web page or framework. |
| `amsal-avatars/react` | `<PersonAvatar />` for React and Next.js. It's marked `'use client'`, and on the server it renders a still SVG, so the person shows before JavaScript loads. |
| `amsal-avatars/native` | `<PersonAvatar />` and `<TouchGazeArea>` for React Native, with react-native-svg. See [React Native](docs/react-native.md). |
| `amsal-avatars/element` | The `<amsal-person>` web component for plain HTML, WordPress and any framework's templates. |
| `amsal-avatars/voice` | `createVoice()`: play text-to-speech audio or the browser's voice, and measure it so the lips follow. |
| `amsal-avatars/assistant` | `MOOD_INSTRUCTIONS`, `extractMood`, `assistantLook`: turn an AI conversation into avatar states and moods. |
| `amsal-avatars/examples` | The 48 ready-made people (`people`, `getPerson`). Kept separate so apps that bring their own don't ship them. |

## Make an avatar the face of your AI

`useAvatarAssistant` (from `amsal-avatars/react`) connects an avatar to any chat: it listens while the user types, thinks while the request is out, speaks while the reply streams or is read aloud with lip-sync, and shows the mood the model chose. Put `MOOD_INSTRUCTIONS` in your system prompt so the model tags its replies (`[mood:happy]`).

```tsx
const { messages, sendMessage, status } = useChat(); // AI SDK, any provider
const voice = useVoice();
const assistant = useAvatarAssistant({ status, reply: lastAssistantText(messages), voice });

<PersonAvatar definition={getPerson('selam')!} {...assistant.avatarProps} />
```

A complete Next.js app with Claude is in [examples/ai-assistant](examples/ai-assistant).

Plain HTML, no build step:

```html
<script type="module" src="https://unpkg.com/amsal/lib/element.js"></script>
<amsal-person preset="dawit" state="working" mood="happy" follow-pointer style="width: 160px"></amsal-person>
<amsal-person src="/avatars/kai.json"></amsal-person>
```

For places that can't run JavaScript, **Export** in the editor also makes an animated **GIF** (email, chat, READMEs), a **video** (MP4 or WebM, for social posts and slides) and a **Lottie** file (Flutter and native iOS/Android apps).

Run `pnpm build:lib` to build the package into `lib/`, or `pnpm pack` to make an installable tarball. CI (`.github/workflows/ci.yml`) runs the typecheck, tests and both builds on every push and pull request.
