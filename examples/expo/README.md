# Amsal on a phone (Expo)

Try `amsal-avatars/native` on an iPhone or Android phone. Select a face from the cast, change its state and mood, and drag a finger to move its gaze. The gallery starts with still thumbnails. Turn on **Animate thumbnails** to compare scrolling with the full cast in motion.

## Run it

You need Node 24, npm (for packing the library) and the **Expo Go** app on your phone.

```sh
cd examples/expo
npm run amsal   # builds the SDK and copies its tarball here
npm install
npm start           # scan the QR code with Expo Go (Android) or the Camera app (iPhone)
```

After changing the library, run `npm run amsal` again, reinstall the tarball, and reload the app.

## What to check

- The avatar blinks, breathes and changes with each state and mood.
- With **Look at my finger** on, touching or dragging anywhere turns the eyes and head toward the finger. Lifting the finger sends them back.
- With the cast showing, scrolling stays smooth. Tap a small avatar to show it big.
- Turn on Reduce Motion in the phone's accessibility settings: the avatars settle into calm poses.
- Send the app to the background and back: the animation pauses and resumes.

## Release-device checks

Build and launch a release on Android with `npx expo run:android --variant release` or on a Mac with `npx expo run:ios --configuration Release --device`. Select a portrait, switch between listening and speaking, drag to change gaze, background and resume the app, and compare scrolling with **Animate thumbnails** off and on.

With the Android example open, run `../../scripts/bench/android-frames.sh`. It collects frame timing and sampled process memory for this app while you exercise it. On iOS use Instruments on the release build and record device model, OS and refresh rate alongside the results.
