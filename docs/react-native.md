# Amsal in React Native

`amsal-avatars/native` draws a live, animated person with [react-native-svg](https://github.com/software-mansion/react-native-svg). It works in Expo and bare React Native apps, on iOS and Android.

## Install

```sh
npm install amsal-avatars react-native-svg
# Expo: npx expo install react-native-svg
# Bare iOS: cd ios && pod install
```

## Use

```tsx
import { PersonAvatar, definePerson } from 'amsal-avatars/native';
import { getPerson } from 'amsal-avatars/examples'; // the 48 ready-made people, only if you want them
import kaiJson from './kai.json'; // a definition exported from the Amsal editor

const kai = definePerson(kaiJson); // checked and typed as PersonDefinition

export function Header() {
  return (
    <>
      <PersonAvatar definition={kai} state="working" mood="happy" size={96} />
      <PersonAvatar definition={getPerson('dawit')!} state="idle" size={48} />
    </>
  );
}
```

`definePerson` checks the JSON and gives it the `PersonDefinition` type. It throws with every problem listed if the file is wrong. Use it for anything you didn't write in code: JSON files, API responses, saved data. For a result instead of an error, use `validatePerson`.

In TypeScript, you can export **TypeScript** from the editor instead of JSON: you get a `.ts` file that's already typed, so you can import it and pass it straight to `definition`.

## Props

| Prop | Default | |
| --- | --- | --- |
| `definition` | required | The person ([contract](person-contract.md)). |
| `state` | `idle` | `thinking`, `working`, `speaking`, `sleeping` and the other states. |
| `mood` | `neutral` | `happy`, `sad`, `curious` and the other moods. |
| `size` | `96` | Width and height in points. |
| `lookAt` | none | Fixed look direction, `{ x, y }` from -1 to 1. |
| `holdGaze` | `false` | Keep the current look. |
| `followTouch` | `false` | Look at the finger while it touches the screen (needs a `TouchGazeArea`, below). |
| `yaw`, `pitch` | none | Viewing angle in radians. |
| `still` | `false` | One fixed pose, no animation. |
| `reducedMotion` | `'system'` | Follows the device's Reduce Motion setting, or force with `true`/`false`. |
| `fps` | `30` | Frames per second while animating (at most 60). |
| `label` | the person's name | Accessible name; `""` hides it from screen readers. |
| `style` | none | Style for the wrapping `View`. |

## Following the finger

Wrap the screen (or the whole app) in `TouchGazeArea` and give avatars `followTouch`:

```tsx
import { PersonAvatar, TouchGazeArea } from 'amsal-avatars/native';

<TouchGazeArea style={{ flex: 1 }}>
  <PersonAvatar definition={kai} followTouch />
  {/* the rest of the screen */}
</TouchGazeArea>
```

`TouchGazeArea` only watches touches; it never takes them, so buttons, scroll views and gestures inside it keep working. A fixed `lookAt` wins over the finger.

## Performance

All avatars share one animation loop, the same one the web version uses. Each frame re-renders only the parts that move. An avatar stops asking for frames once it's `still`, or calm under Reduce Motion, and the loop pauses while the app is in the background. For many small avatars, such as a list or grid, lower their `fps` (20 is plenty at 64 points).

## Try it on a phone

[`examples/expo`](../examples/expo) is a small Expo app with every state, mood and touch-follow, plus the whole cast as live avatars. See its README.

## Differences from the web

- **Finishes:** only `flat` is drawn. `porcelain` and `paper` use SVG patterns or filters outside the native renderer, so they fall back to `flat`.
- **Pointer:** phones have no mouse, so `followPointer` becomes `followTouch` (above).

## Portable portraits and speech

The native component accepts the same `asPortrait(definition)`, `face.portrait`, and `face.irisColor` as the web renderer. Drive `viseme` with the current cue shape when the audio player reports a boundary, and clear it when paused or stopped. Pass a numeric `speech` level for amplitude-only playback. Use `still` in a directory of small avatars and animate the selected person for a smoother scroll.
