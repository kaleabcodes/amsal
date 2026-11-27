# Kinfigure

A standalone React editor for customizable human avatars. Choose from 29 people, edit their appearance, turn and tilt the preview, and export SVG or JSON.

## Run locally

Use Node.js 24 and pnpm 12.

```sh
pnpm install
pnpm dev
```

Run `pnpm test` for the renderer and sharing tests, `pnpm typecheck` for TypeScript, and `pnpm build` for the production site.

The avatar format is documented in [the person contract](docs/person-contract.md).
