# Person definition contract — v1

A person is a head-and-shoulders character built from named parts. It has its own colors. The runtime handles the shading, gaze, blinking, expressions and motion.

```json
{
  "version": 1,
  "kind": "person",
  "id": "kai",
  "name": "Kai",
  "skin": "#e8b48f",
  "age": "adult",
  "hair": { "style": "spiky", "color": "#ff8a7a", "tips": "#3b6cf0" },
  "face": { "brows": "soft", "nose": "button", "mouth": "smile", "freckles": false, "blush": true, "facialHair": "none" },
  "outfit": { "style": "jacket", "color": "#2f5fd0", "accent": "#f4efe6" },
  "accessories": [{ "kind": "headphones", "color": "#3a3f4b" }]
}
```

- `kind` is always `"person"`. `id` is a lowercase slug and `name` is up to 48 characters.
- Every color is `#rgb` or `#rrggbb`.
- `age` (optional): `child`, `teen`, `adult` (default), `middle-aged` or `senior`. Children and teens get bigger eyes, a smaller nose and mouth, narrower shoulders and rosier cheeks. Middle age adds crow's feet and smile lines, and seniors also get a lined forehead and bags under the eyes. Age doesn't recolor the hair: give a senior gray hair with `hair.color` if you want it. A child never shows facial hair, even if `face.facialHair` is set.
- `hair.style`: `none`, `buzz`, `short`, `side-part`, `quiff`, `spiky`, `curly`, `afro`, `puffs`, `bun`, `ponytail`, `bob`, `wavy`, `long`, `bangs`, `mohawk`, `pixie`, `curtains`, `undercut`, `top-knot`, `slick-back`, `pigtails`, `braids`, `locs`, `shuruba` (Ethiopian cornrows braided back, with hanging braids), `taper-fade`, `high-top`, and `short-twists`. `tips` (optional) is the color the hair fades into toward its ends.
- `face` (optional, and so is each of its fields):
  - `eyeShape`: `almond` (default), `round`, `upturned`, `downturned`, `hooded` or `monolid`.
  - `brows`: `soft`, `thick`, `arched` or `none`.
  - `nose`: `button`, `round`, `long`, `wide`, `narrow`, `hooked` or `upturned`.
  - `lips`: `medium` (default), `full`, `thin`, `wide` or `heart`.
  - `mouth`: `smile`, `soft`, `grin` or `open`. This is the resting mouth; moods and states change it.
  - `freckles`, `blush`: true or false.
  - `moles`, `vitiligo`, `dimples`: true or false. Moles and vitiligo patches are placed for each person, the same every time.
  - `makeup`: an object, every part optional: `eyeliner` (true or false), and `eyeshadow`, `lipstick` and `blush` colors (`#rgb` or `#rrggbb`).
  - `facialHair`: `none`, `stubble`, `mustache` or `beard`.
  - `facialHairColor`, `eyeColor`: colors.
- `outfit.style`: `tee`, `collar`, `jacket`, `hoodie`, `sweater`, `habesha-kemis` (the Ethiopian cotton dress, a tibeb border round the neck and down the chest) or `netela` (a cotton shawl over both shoulders, its edges in tibeb), `embroidered-tunic`, `kuta` (a wrap shown over one shoulder), and `gabi` (a thicker wrap drawn in folds). `accent` colors a jacket's inner shirt, a collar, a hoodie's strings, or the tibeb (green by default).
- `accessories` (optional): `glasses-round`, `glasses-square`, `sunglasses`, `beanie`, `cap`, `headphones`, `headset`, `earbuds`, `face-mask`, `bandana`, `earrings`, each with an optional `color`. A person can wear each kind once, one hat, one pair of glasses, one audio accessory and one face covering at a time.
- Unknown fields are rejected. Call `validatePerson` before rendering definitions you didn't write.

## Finishes

A finish is a render option, not part of the definition: `material` on `mountPerson` or `renderPersonSvg`. It covers skin, hair, beard, outfit and hats; eyes, brows, mouth and glasses always stay crisp.

| | |
| --- | --- |
| `flat` | Smooth clay (default). |
| `porcelain` | Warm satin ceramic with painted sprigs beneath the garment trim. |
| `paper` | Matte paper layers with a soft cast shadow at each cut edge. |

## How states and moods show

| | |
| --- | --- |
| `happy` | Eyes curve into arcs, the smile opens and the cheeks flush. In `idle` they also hop. |
| `thinking` | Looks up and away, one brow raised, mouth pursed, a typing bubble beside the head. |
| `working` | Eyes dart down at the work; now and then a halo of ribbons sweeps round the crown. |
| `waiting` | Eyes narrow, the smile flattens. |
| `blocked` | Brows knit, a frown, a red badge. |
| `done` | Beams while a halo of ribbons sweeps round the crown and sparkles twinkle, then rests. |
| `listening` | Tilts the head and nods gently. |
| `reading` | Looks down and scans from left to right. |
| `speaking` | Opens and closes the mouth at a conversational pace. |
| `surprised` | Lifts the head and opens the mouth wide. |
| `stretching` | Reaches upward and leans from side to side. |
| `sleeping` | Closes the eyes and breathes slowly. |

The emotion picker also supports sad, angry, worried, curious, shy, excited, surprised (brows up, a small open "oh"), confused (one brow up, a puzzled tilt), calm (soft half-lidded eyes), proud (a confident grin), loving (rosy cheeks, a fond tilt) and scared (brows pulled up, a grimace). Expressions combine with any activity and persist in shared links.

## Portrait geometry

Set `face.portrait.preset` to `heart`, `square`, `round`, or `oblong` (the earlier names `hirut`, `dawit`, `bontu` and `tesfaye` still work) to enable sculpted cheeks and jaws, shaped nose wings and independent eyelids. Omit the field for the original artwork. Optional `face.portrait.adjust` entries override the preset with numbers from −1 to 1. The keys are `width`, `jaw`, `spacing`, `lids`, `bridge`, and `lips`. Delete an override to restore that feature’s preset value. Use `face.irisColor` for the visible iris. The older `eyeColor` field retains its existing ink behavior.

`asPortrait(definition)` returns an opt-in portrait for any existing definition. Its four named cast members have authored proportions and other identities get deterministic variations. `personFromId(accountId, displayName)` creates a version-one generated identity from a case-sensitive account ID. The display name can change independently. Store the returned JSON to preserve a permanent snapshot.
