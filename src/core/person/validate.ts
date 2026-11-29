/** Validation for person definitions (see types.ts). Unknown fields are rejected. */
import { LEGACY_PORTRAITS, PORTRAITS } from './portrait.ts';
import { parseHex } from '../color.ts';
import {
  ACCESSORY_KINDS,
  AGES,
  AUDIO_ACCESSORIES,
  FACE_COVERINGS,
  BROW_STYLES,
  EYE_SHAPES,
  LIP_SHAPES,
  FACIAL_HAIR,
  HAIR_STYLES,
  MOUTH_STYLES,
  NOSE_STYLES,
  PORTRAIT_FEATURES,
  OUTFIT_STYLES,
  type PersonDefinition,
  type PersonValidationResult,
} from './types.ts';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function validatePerson(input: unknown): PersonValidationResult {
  const errors: string[] = [];
  const unknownKeys = (obj: Record<string, unknown>, allowed: string[], at: string) => {
    for (const key of Object.keys(obj)) if (!allowed.includes(key)) errors.push(`${at}${key}: unknown field`);
  };
  const color = (v: unknown, at: string, optional = false) => {
    if (v === undefined && optional) return;
    if (!parseHex(v)) errors.push(`${at}: expected a #rgb or #rrggbb color`);
  };
  const oneOf = (v: unknown, list: readonly string[], at: string, optional = false) => {
    if (v === undefined && optional) return;
    if (typeof v !== 'string' || !list.includes(v)) errors.push(`${at}: expected one of ${list.join(', ')}`);
  };

  if (!isObject(input)) return { ok: false, errors: ['expected an object'] };
  // `$schema` lets editors find the JSON Schema; it's allowed and ignored.
  unknownKeys(input, ['$schema', 'version', 'kind', 'id', 'name', 'skin', 'age', 'hair', 'face', 'outfit', 'accessories'], '');
  if (input.version !== 1) errors.push('version: expected 1');
  if (input.kind !== 'person') errors.push('kind: expected "person"');
  if (typeof input.id !== 'string' || !SLUG.test(input.id) || input.id.length > 48) errors.push('id: expected a lowercase slug of up to 48 characters');
  if (typeof input.name !== 'string' || !input.name.trim() || input.name.length > 48) errors.push('name: expected a name of 1 to 48 characters');
  color(input.skin, 'skin');
  oneOf(input.age, AGES, 'age', true);

  if (!isObject(input.hair)) errors.push('hair: expected an object');
  else {
    unknownKeys(input.hair, ['style', 'color', 'tips'], 'hair.');
    oneOf(input.hair.style, HAIR_STYLES, 'hair.style');
    color(input.hair.color, 'hair.color');
    color(input.hair.tips, 'hair.tips', true);
  }

  if (input.face !== undefined) {
    if (!isObject(input.face)) errors.push('face: expected an object');
    else {
      const f = input.face;
      unknownKeys(f, ['brows', 'nose', 'mouth', 'freckles', 'blush', 'facialHair', 'facialHairColor', 'eyeColor', 'portrait', 'irisColor', 'eyeShape', 'lips', 'moles', 'vitiligo', 'dimples', 'makeup'], 'face.');
      oneOf(f.lips, LIP_SHAPES, 'face.lips', true);
      oneOf(f.eyeShape, EYE_SHAPES, 'face.eyeShape', true);
      oneOf(f.brows, BROW_STYLES, 'face.brows', true);
      oneOf(f.nose, NOSE_STYLES, 'face.nose', true);
      oneOf(f.mouth, MOUTH_STYLES, 'face.mouth', true);
      oneOf(f.facialHair, FACIAL_HAIR, 'face.facialHair', true);
      for (const key of ['freckles', 'blush', 'moles', 'vitiligo', 'dimples'] as const) {
        if (f[key] !== undefined && typeof f[key] !== 'boolean') errors.push(`face.${key}: expected true or false`);
      }
      color(f.facialHairColor, 'face.facialHairColor', true);
      color(f.irisColor, 'face.irisColor', true);
      if (f.makeup !== undefined) {
        if (!isObject(f.makeup)) errors.push('face.makeup: expected an object');
        else {
          unknownKeys(f.makeup, ['eyeliner', 'eyeshadow', 'lipstick', 'blush'], 'face.makeup.');
          if (f.makeup.eyeliner !== undefined && typeof f.makeup.eyeliner !== 'boolean') errors.push('face.makeup.eyeliner: expected true or false');
          for (const key of ['eyeshadow', 'lipstick', 'blush'] as const) color(f.makeup[key], `face.makeup.${key}`, true);
        }
      }
      if (f.portrait !== undefined) {
        if (!isObject(f.portrait)) errors.push('face.portrait: expected an object');
        else {
          unknownKeys(f.portrait, ['preset', 'adjust'], 'face.portrait.');
          oneOf(f.portrait.preset, [...Object.keys(PORTRAITS), ...Object.keys(LEGACY_PORTRAITS)], 'face.portrait.preset');
          const adjust = f.portrait.adjust;
          if (adjust !== undefined) {
            if (!isObject(adjust)) errors.push('face.portrait.adjust: expected an object');
            else {
              unknownKeys(adjust, [...PORTRAIT_FEATURES], 'face.portrait.adjust.');
              for (const [key, value] of Object.entries(adjust)) {
                if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > 1)
                  errors.push(`face.portrait.adjust.${key}: expected a number between -1 and 1`);
              }
            }
          }
        }
      }
      color(f.eyeColor, 'face.eyeColor', true);
    }
  }

  if (!isObject(input.outfit)) errors.push('outfit: expected an object');
  else {
    unknownKeys(input.outfit, ['style', 'color', 'accent'], 'outfit.');
    oneOf(input.outfit.style, OUTFIT_STYLES, 'outfit.style');
    color(input.outfit.color, 'outfit.color');
    color(input.outfit.accent, 'outfit.accent', true);
  }

  if (input.accessories !== undefined) {
    if (!Array.isArray(input.accessories)) errors.push('accessories: expected a list');
    else {
      const seen = new Set<string>();
      input.accessories.forEach((a, i) => {
        const at = `accessories[${i}]`;
        if (!isObject(a)) return errors.push(`${at}: expected an object`);
        unknownKeys(a, ['kind', 'color'], `${at}.`);
        oneOf(a.kind, ACCESSORY_KINDS, `${at}.kind`);
        color(a.color, `${at}.color`, true);
        if (typeof a.kind === 'string') {
          if (seen.has(a.kind)) errors.push(`${at}.kind: ${a.kind} is listed twice`);
          seen.add(a.kind);
        }
      });
      if (AUDIO_ACCESSORIES.filter((kind) => seen.has(kind)).length > 1) errors.push('accessories: wear one audio accessory at a time');
      if (FACE_COVERINGS.filter((kind) => seen.has(kind)).length > 1) errors.push('accessories: wear one face covering at a time');
      const hats = ['beanie', 'cap'].filter((k) => seen.has(k));
      if (hats.length > 1) errors.push('accessories: wear one hat at a time');
      const glasses = ['glasses-round', 'glasses-square', 'sunglasses'].filter((k) => seen.has(k));
      if (glasses.length > 1) errors.push('accessories: wear one pair of glasses at a time');
    }
  }

  if (errors.length) return { ok: false, errors };
  // Normalize: trim the name and drop nothing else, so the value round-trips through JSON.
  // A valid definition is plain JSON, so a JSON copy is exact (and works where structuredClone doesn't, like older React Native).
  const value = JSON.parse(JSON.stringify(input)) as PersonDefinition;
  value.name = value.name.trim();
  return { ok: true, value };
}

/**
 * A checked, typed person from anything: a JSON import, an API response, local storage.
 *
 *   import kaiJson from './kai.json';
 *   const kai = definePerson(kaiJson); // PersonDefinition
 *
 * Throws with every problem listed when the input isn't a valid definition.
 */
export function definePerson(input: unknown): PersonDefinition {
  const result = validatePerson(input);
  if (result.ok) return result.value;
  throw new TypeError(`amsal: invalid person definition\n  ${result.errors.join('\n  ')}`);
}

/** True for anything shaped like a person definition (it may still fail validation). */
export function isPersonDefinition(value: unknown): value is PersonDefinition {
  return isObject(value) && value.kind === 'person';
}
