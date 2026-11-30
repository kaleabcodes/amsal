# Changelog

All notable changes to `amsal-avatars`. Versions follow [semver](https://semver.org): while the version is `0.x`, a minor release may change behavior, and the person format keeps `version: 1` until a breaking change, which would come with a migration.

## 0.3.1 — 2026-11-30
- `voice.playChunks(chunks)` plays speech that arrives in pieces (for example a streamed text-to-speech response), decoding and queueing each piece with lip-sync as it lands. `useAvatarAssistant` accepts `{ audio: AsyncIterable<Uint8Array> }` from `speak`.

## 0.3.0 — 2026-11-30
- `connectOpenAIRealtime` in `amsal-avatars/live`: the same spoken conversation over OpenAI Realtime (WebRTC), next to `connectGeminiLive`.
- The `happy` mood keeps the eyes open, with a smiling squint, raised cheeks and a fuller smile, instead of closed arcs. The closed-eye laugh stays for the `done` celebration.
- Talking gestures: while a person speaks they nod on stressed words, raise their brows when the voice rises, blink at pauses and move their head a little, all from the sound. `analyzeSpeech` now reports the voice pitch; `createTalkGestures` and a `gesture` render option are exported.
- `amsal-avatars/live`: `connectGeminiLive` holds a spoken conversation with Gemini Live using a one-time token from your server. The microphone streams in, the answer plays through the voice with lip-sync, and the person stops when interrupted.
- `voice.play` accepts a decoded AudioBuffer, and `voice.stream(samples, sampleRate)` plays raw audio chunks back to back with lip-sync.
- `useAvatarAssistant({ speakWhileStreaming: true })` starts speaking after the first sentence instead of waiting for the whole reply.
- `visemesFromHeadTTS` reads HeadTTS (free in-browser Kokoro voice) visemes; `visemesFromText` gives vowels more time than consonants.
- Lips that read the sound: `voice.mouth()` analyses the playing audio (formants and hiss) and shapes the mouth for each sound, so plain TTS audio, live calls and any language get open, spread, rounded and teeth-together shapes instead of loudness alone. `useAvatarAssistant` uses it automatically when no visemes are given. Also exported as `analyzeSpeech`.
- Natural mouth motion: talking mouths ease between shapes (open fast, close slower, seal on m, b and p) instead of snapping; visemes are read 40 ms ahead of the audio and the jaw follows loudness. New `mouth` option on every renderer, plus `mouthFromViseme` and `createMouthMotion`.
- The `sleeping` state shows a floating "Zzz", so a sleeping person reads as asleep even in a still image.

## 0.2.2 — 2026-11-29
- The repository is now [kaleabcodes/amsal-avatars](https://github.com/kaleabcodes/amsal-avatars), matching the package name; old links redirect.
- Studio: the random person starts from the designed cast and varies it naturally, so every result looks like a person. The Name field is gone.
- Face shapes are named for their shape: `heart`, `square`, `round` and `oblong`. The earlier names (`hirut`, `dawit`, `bontu`, `tesfaye`) still work and draw the same faces.
- New Ethiopian traditional outfits: `jano`, `kaba` and `zuria`.

## 0.2.1 — 2026-11-29
- Amsal is open source under the MIT license. The source is at [github.com/kaleabcodes/amsal-avatars](https://github.com/kaleabcodes/amsal-avatars), and npm links to it.
- Releases are signed with npm provenance.

## 0.2.0 — 2026-11-28

### Faces that look like people
- Eyes: the upper lid covers the top of the iris; the iris has depth, a dark rim and two catchlights; the whites are shaded and warmed toward the skin; tear ducts, a lash line and a lower lid.
- Skin lighting with warm shadows and highlights on the face planes, tuned for every skin tone.
- Noses with nostrils, shaded wings and a cast shadow; lips colored from the skin with a sheen; a natural neck; shaped ears; hair shine and soft hairlines.

### Expressions and speech
- `expression`: 17 face controls named as ARKit blend shapes (`eyeBlinkLeft`, `jawOpen`, `mouthPucker`…), 0 to 1, layered over the mood. Winks, single squints and puckers are now possible. `validateExpression` checks expressions from outside.
- 15-viseme lip sync (`sil PP FF TH DD kk CH SS nn RR aa E ih oh ou`) with adapters: `visemesFromAzure`, `visemesFromCharacters`, `visemesFromWords`, `visemesFromText`. The older four names still work.
- `voice.time()` reports the playback position; `useAvatarAssistant`'s `speak` may return `{ audio, visemes }`.
- Lifelike motion: irregular blinks that close fast and open slower, half blinks, eyes that never freeze, and glances the head follows.
- `lookAt` and `expression` may be functions read every frame.

### Customization
- `face.eyeShape`: almond, round, upturned, downturned, hooded, monolid.
- `face.nose`: adds wide, narrow, hooked and upturned. Generated people (`personFromId`) keep the original three, so existing ids look the same.
- `face.lips`: medium, full, thin, wide, heart.
- `face.moles`, `face.vitiligo`, `face.dimples`, and `face.makeup` (eyeliner, eyeshadow, lipstick, blush).
- `hearing-aids` accessory.
- Studio: undo and redo (Ctrl+Z, Ctrl+Shift+Z), a random person button, and "Describe someone" to make a person from a sentence.

### Performance and tooling
- `detail: 'low'` leaves out fine shading on small avatars; live avatars under 80 px use it automatically.
- `<AvatarImage>` (from `amsal-avatars/react`): a still image that comes alive on hover, for lists and grids.
- The library is minified, and CI checks its gzipped size against a budget.
- `amsal-avatars/person.schema.json`: a JSON Schema for person files, for editor autocomplete and AI tools.

## 0.1.2 — 2026-11-28
- Published without dev dependencies or build scripts in `package.json`.

## 0.1.1 — 2026-11-28
- New README and a proprietary license (the earlier MIT notice is kept for third-party portions).

## 0.1.0 — 2026-11-27
- First release: 48 ready-made people, 12 states, 14 moods, three finishes, React, Next.js, React Native, a web component, voice lip-sync and AI assistant helpers.
