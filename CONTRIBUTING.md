# Contributing to Amsal

Thanks for helping! Bug reports, new looks (hairstyles, outfits, accessories), docs fixes and ideas are all welcome.

## Getting started

Use Node.js 24 and pnpm 12.

```sh
git clone https://github.com/kaleabcodes/amsal-avatars.git
cd amsal-avatars
pnpm install
pnpm dev        # the website and studio at http://localhost:5173
```

Before you open a pull request, run the same checks CI runs:

```sh
pnpm typecheck
pnpm test
pnpm build && pnpm build:lib && node scripts/check-size.mjs
```

The AI demo on the website needs a `GOOGLE_GENERATIVE_AI_API_KEY` in `.env.local` (see `.env.example`). Everything else works without it.

## Where things live

| Path | What |
| --- | --- |
| `src/core/person/render.ts` | How a person is drawn: face, hair, outfits, accessories |
| `src/core/person/types.ts` | The person format and every allowed value |
| `src/core/person/validate.ts` | Checks definitions; keep it in step with `types.ts` |
| `src/core/motion.ts` | States, moods, blinking and gaze |
| `src/People.tsx` | The studio |
| `src/site/` | The website and docs |
| `tests/` | Vitest tests |

## Adding a new look

A new hairstyle, outfit or accessory usually touches:

1. `src/core/person/types.ts`: add it to its list (`HAIR_STYLES`, `OUTFIT_STYLES`, `ACCESSORY_KINDS`…).
2. `src/core/person/render.ts`: draw it. Keep shapes few, take colors from the palette, and check it on dark and light skin.
3. `docs/person-contract.md`: document the new value. The docs table and JSON Schema pick it up from the list.
4. A test in `tests/`.

Please don't append to lists that `src/core/person/generate.ts` picks from by position without freezing that pick: it would change the avatar existing users get.

## Pull requests

- Keep each pull request to one change, with a short description of what and why.
- Add or update tests for behavior changes.
- Screenshots help for anything visual.
- By contributing you agree your work is released under the [MIT license](LICENSE).

## Reporting bugs

[Open an issue](https://github.com/kaleabcodes/amsal-avatars/issues/new/choose) with what you did, what you expected and what happened, plus your browser or React Native version.
