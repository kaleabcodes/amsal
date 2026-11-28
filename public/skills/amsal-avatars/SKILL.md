---
name: amsal-avatars
description: Integrate Amsal animated avatars into a web or React Native app. Use when adding an Amsal character, customizing its appearance, or connecting its state and mood to an existing interaction.
---

# Amsal avatars

Use the app's package manager to add `amsal-avatars` if needed. Choose the renderer that matches the target and check the exports and types in the installed version.

- React and Next.js use `PersonAvatar` from `amsal-avatars/react`. In a Next.js App Router project, put hooks and event handlers in a client component.
- Vanilla JS uses `mountPerson(host, { definition })` from `amsal-avatars/dom`. Keep the returned instance, call `update({ state, mood })` as the app changes, and call `destroy()` when the host unmounts.
- For static SVG on the server, use `renderPersonSvg(definition, options)` from `amsal-avatars`.
- In React Native, use `PersonAvatar` from `amsal-avatars/native` with `react-native-svg`. Expo projects can install both packages with `npx expo install amsal-avatars react-native-svg`.

## Connect the avatar to the app

Start with a cast member from `amsal-avatars/examples` or the user's exported Studio definition. For a user-supplied cast ID, handle a missing result from `getPerson`. For imported user JSON, call `validatePerson` and use the validated value on success.

Drive `state` from the app's actual lifecycle. Use `mood` for the character's expression. For example, a save button can show Hirut working until its request settles:

```tsx
import { PersonAvatar } from 'amsal-avatars/react';
import { getPerson } from 'amsal-avatars/examples';

const hirut = getPerson('hirut')!;

export function SaveAvatar({ status }: { status: 'idle' | 'saving' | 'saved' | 'error' }) {
  const states = { idle: 'idle', saving: 'working', saved: 'done', error: 'blocked' } as const;
  return <PersonAvatar definition={hirut} state={states[status]} size={96} />;
}
```

For a chat integration, bind the existing chat lifecycle to `useAvatarAssistant` from `amsal-avatars/react`. The app supplies the model response. Consult the [assistant examples](https://amsal.kaleabcodes.dev/#/docs/assistant) for the hook inputs and optional voice wiring.

Check the avatar through the app interaction that drives it, including the return to idle or the error state where applicable. The [person format](https://amsal.kaleabcodes.dev/#/docs/contract) documents supported appearance fields.

For SDK versions exporting `asPortrait` and `personFromId`, opt an existing definition into authored facial geometry with `asPortrait(person)`, or derive one from a stable account ID with `personFromId(id, displayName)`. Use still portraits for profile directories and the live renderer for the active speaker. If the audio provider supplies timestamps, sample `visemeAt(cues, audio.currentTime)` and clear mouth cues when playback stops.
