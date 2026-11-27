# Amsal on a phone (Expo)

A small app for trying `amsal-avatars/native` on a real iPhone or Android phone: one big avatar to switch through every state and mood (touch anywhere and it looks at your finger), and the whole ready-made cast as live avatars to check that many stay smooth.

## Run it

You need Node 24, pnpm (for packing the library) and the **Expo Go** app on your phone.

```sh
cd examples/expo
npm run amsal   # builds the library from ../.. and installs it here
npm install
npm start           # scan the QR code with Expo Go (Android) or the Camera app (iPhone)
```

After changing the library, run `npm run amsal` again and reload the app.

## What to check

- The avatar blinks, breathes and changes with each state and mood.
- With **Look at my finger** on, touching or dragging anywhere turns the eyes and head toward the finger. Lifting the finger sends them back.
- With the cast showing, scrolling stays smooth. Tap a small avatar to show it big.
- Turn on Reduce Motion in the phone's accessibility settings: the avatars settle into calm poses.
- Send the app to the background and back: the animation pauses and resumes.
