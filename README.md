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

The editor exports a definition, as JSON or as a typed TypeScript file. The `amsal` package brings it to life. Wrap JSON in `definePerson(json)` to check it and type it as a `PersonDefinition`. The editor's **Code** tab gives a ready-to-paste snippet for React, Next.js, React Native and plain HTML.

| Import | For |
| --- | --- |
| `amsal` | Core: `renderPersonSvg`, `personFrame`, `definePerson`, `validatePerson`. No DOM, runs anywhere. |
| `amsal/dom` | `mountPerson(element, options)` for any web page or framework. |
| `amsal/react` | `<PersonAvatar />` for React and Next.js. It's marked `'use client'`, and on the server it renders a still SVG, so the person shows before JavaScript loads. |
| `amsal/native` | `<PersonAvatar />` and `<TouchGazeArea>` for React Native, with react-native-svg. See [React Native](docs/react-native.md). |
| `amsal/element` | The `<amsal-person>` web component for plain HTML, WordPress and any framework's templates. |
| `amsal/examples` | The 48 ready-made people (`people`, `getPerson`). Kept separate so apps that bring their own don't ship them. |

Plain HTML, no build step:

```html
<script type="module" src="https://unpkg.com/amsal/lib/element.js"></script>
<amsal-person preset="dawit" state="working" mood="happy" follow-pointer style="width: 160px"></amsal-person>
<amsal-person src="/avatars/kai.json"></amsal-person>
```

For places that can't run JavaScript, **Export** in the editor also makes an animated **GIF** (email, chat, READMEs), a **video** (MP4 or WebM, for social posts and slides) and a **Lottie** file (Flutter and native iOS/Android apps).

Run `pnpm build:lib` to build the package into `lib/`, or `pnpm pack` to make an installable tarball. CI (`.github/workflows/ci.yml`) runs the typecheck, tests and both builds on every push and pull request.
