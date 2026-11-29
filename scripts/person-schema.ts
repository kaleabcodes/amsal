// Writes schema/person.schema.json: a JSON Schema for person definitions, built from the same
// lists the validator uses, so editors and AI tools see exactly the allowed values.
//   node scripts/person-schema.ts
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  ACCESSORY_KINDS,
  AGES,
  BROW_STYLES,
  EYE_SHAPES,
  FACIAL_HAIR,
  HAIR_STYLES,
  LIP_SHAPES,
  MOUTH_STYLES,
  NOSE_STYLES,
  OUTFIT_STYLES,
  PORTRAIT_FEATURES,
} from '../src/core/person/types.ts';
import { LEGACY_PORTRAITS, PORTRAITS } from '../src/core/person/portrait.ts';

const color = { type: 'string', pattern: '^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$', description: '#rgb or #rrggbb' };
const oneOf = (values: readonly string[], description?: string) => ({ enum: [...values], ...(description ? { description } : {}) });

const schema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://unpkg.com/amsal-avatars/schema/person.schema.json',
  title: 'Amsal person',
  description: 'A head-and-shoulders person for amsal-avatars. Check definitions you did not write with validatePerson.',
  type: 'object',
  additionalProperties: false,
  required: ['version', 'kind', 'id', 'name', 'skin', 'hair', 'outfit'],
  properties: {
    $schema: { type: 'string' },
    version: { const: 1 },
    kind: { const: 'person' },
    id: { type: 'string', pattern: '^[a-z0-9][a-z0-9-]*$', description: 'Lowercase slug, e.g. "maya".' },
    name: { type: 'string', minLength: 1, maxLength: 48 },
    skin: { ...color, description: 'Skin tone, #rgb or #rrggbb.' },
    age: oneOf(AGES, 'Default adult.'),
    hair: {
      type: 'object',
      additionalProperties: false,
      required: ['style', 'color'],
      properties: { style: oneOf(HAIR_STYLES), color, tips: { ...color, description: 'Dyed tips the hair fades into.' } },
    },
    face: {
      type: 'object',
      additionalProperties: false,
      properties: {
        portrait: {
          type: 'object',
          additionalProperties: false,
          required: ['preset'],
          properties: {
            preset: oneOf([...Object.keys(PORTRAITS), ...Object.keys(LEGACY_PORTRAITS)], 'heart, square, round or oblong (earlier names still accepted).'),
            adjust: {
              type: 'object',
              additionalProperties: false,
              properties: Object.fromEntries(PORTRAIT_FEATURES.map((k) => [k, { type: 'number', minimum: -1, maximum: 1 }])),
            },
          },
        },
        irisColor: color,
        eyeShape: oneOf(EYE_SHAPES, 'Default almond.'),
        brows: oneOf(BROW_STYLES, 'Default soft.'),
        nose: oneOf(NOSE_STYLES, 'Default button.'),
        lips: oneOf(LIP_SHAPES, 'Default medium.'),
        mouth: oneOf(MOUTH_STYLES, 'The resting mouth. Default smile.'),
        freckles: { type: 'boolean' },
        blush: { type: 'boolean', description: 'Rosy cheeks. Default true.' },
        moles: { type: 'boolean' },
        vitiligo: { type: 'boolean' },
        dimples: { type: 'boolean' },
        makeup: {
          type: 'object',
          additionalProperties: false,
          properties: { eyeliner: { type: 'boolean' }, eyeshadow: color, lipstick: color, blush: color },
        },
        facialHair: oneOf(FACIAL_HAIR, 'Default none.'),
        facialHairColor: color,
        eyeColor: { ...color, description: 'Expression ink. Use irisColor for the iris.' },
      },
    },
    outfit: {
      type: 'object',
      additionalProperties: false,
      required: ['style', 'color'],
      properties: { style: oneOf(OUTFIT_STYLES), color, accent: color },
    },
    accessories: {
      type: 'array',
      description: 'At most one of each kind, one hat, one pair of glasses, one audio accessory and one face covering.',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['kind'],
        properties: { kind: oneOf(ACCESSORY_KINDS), color },
      },
    },
  },
};

const dir = fileURLToPath(new URL('../schema', import.meta.url));
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/person.schema.json`, `${JSON.stringify(schema, null, 2)}\n`);
console.log('wrote schema/person.schema.json');
