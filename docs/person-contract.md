# Person definition contract — v1

A person is a head-and-shoulders character built from named parts. It has its own colors. The runtime handles the shading, gaze, blinking, expressions and motion.

```json
{
  "version": 1,
  "kind": "person",
  "id": "kai",
  "name": "Kai",
  "skin": "#e8b48f",
  "hair": { "style": "spiky", "color": "#ff8a7a", "tips": "#3b6cf0" },
  "face": { "brows": "soft", "nose": "button", "mouth": "smile", "freckles": false, "blush": true, "facialHair": "none" },
  "outfit": { "style": "jacket", "color": "#2f5fd0", "accent": "#f4efe6" },
  "accessories": [{ "kind": "headphones", "color": "#3a3f4b" }]
}
```

- `kind` is always `"person"`. `id` is a lowercase slug and `name` is up to 48 characters.
- Every color is `#rgb` or `#rrggbb`.
- `hair.style`: `none`, `buzz`, `short`, `side-part`, `quiff`, `spiky`, `curly`, `afro`, `puffs`, `bun`, `ponytail`, `bob`, `wavy`, `long`, `bangs`, `mohawk`, `pixie`, `curtains`, `undercut`, `top-knot`, `slick-back`, `pigtails`, `braids`, `locs`, `shuruba` (Ethiopian cornrows braided back, with hanging braids). `tips` (optional) is the color the hair fades into toward its ends.
- `face` (optional, and so is each of its fields):
  - `brows`: `soft`, `thick`, `arched` or `none`.
  - `nose`: `button`, `round` or `long`.
  - `mouth`: `smile`, `soft`, `grin` or `open`. This is the resting mouth; moods and states change it.
  - `freckles`, `blush`: true or false.
  - `facialHair`: `none`, `stubble`, `mustache` or `beard`.
  - `facialHairColor`, `eyeColor`: colors.
- `outfit.style`: `tee`, `collar`, `jacket`, `hoodie`, `sweater`, `habesha-kemis` (the Ethiopian cotton dress, a tibeb border round the neck and down the chest) or `netela` (a cotton shawl over both shoulders, its edges in tibeb). `accent` colors a jacket's inner shirt, a collar, a hoodie's strings, or the tibeb (green by default).
- `accessories` (optional): `glasses-round`, `glasses-square`, `sunglasses`, `beanie`, `cap`, `headphones`, `earrings`, each with an optional `color`. A person can wear each kind once, one hat at a time and one pair of glasses at a time.
- Unknown fields are rejected. Call `validatePerson` before rendering definitions you didn't write.

## Finishes

A finish is a render option, not part of the definition: `material` on `mountPerson` or `renderPersonSvg`. It covers skin, hair, beard, outfit and hats; eyes, brows, mouth and glasses always stay crisp.

| | |
| --- | --- |
| `flat` | Smooth clay (default). |
| `fluffy` | Plush fur with fuzzy edges; skin is short, soft velvet. |
| `comic` | Cel-shaded: hard light and shadow bands and a bold ink outline. |

## How states and moods show

| | |
| --- | --- |
| `happy` | Eyes curve into arcs, the smile opens and the cheeks flush. In `idle` they also hop. |
| `thinking` | Looks up and away, one brow raised, mouth pursed, a typing bubble beside the head. |
| `working` | Eyes dart down at the work; now and then a halo of ribbons sweeps round the crown. |
| `waiting` | Eyes narrow, the smile flattens. |
| `blocked` | Brows knit, a frown, a red badge. |
| `done` | Beams while a halo of ribbons sweeps round the crown and sparkles twinkle, then rests. |
