/** Ready-made people, a varied cast to start from. */
import type { PersonDefinition } from './types.ts';

const person = (p: Omit<PersonDefinition, 'version' | 'kind'>): PersonDefinition => ({ version: 1, kind: 'person', ...p });

export const people: readonly PersonDefinition[] = [
  person({ id: 'dawit', name: 'Dawit', skin: '#935c40', hair: { style: 'taper-fade', color: '#241b19' }, face: { brows: 'thick', facialHair: 'stubble' }, outfit: { style: 'embroidered-tunic', color: '#f9f4e9', accent: '#315989' } }),
  person({ id: 'senait', name: 'Senait', skin: '#82533a', hair: { style: 'shuruba', color: '#332923', tips: '#8e8071' }, face: { brows: 'soft', mouth: 'soft' }, outfit: { style: 'netela', color: '#fcf1db', accent: '#385871' }, accessories: [{ kind: 'glasses-round', color: '#81583a' }] }),
  person({ id: 'biniam', name: 'Biniam', skin: '#72452e', hair: { style: 'high-top', color: '#201918' }, face: { brows: 'thick', mouth: 'grin' }, outfit: { style: 'jacket', color: '#395780', accent: '#edc479' }, accessories: [{ kind: 'earbuds', color: '#ded8ce' }] }),
  person({ id: 'bontu', name: 'Bontu', skin: '#915f40', hair: { style: 'puffs', color: '#35231b' }, face: { nose: 'round', freckles: true }, outfit: { style: 'sweater', color: '#a65142' }, accessories: [{ kind: 'earrings', color: '#f2c879' }] }),
  person({ id: 'tesfaye', name: 'Tesfaye', skin: '#966344', age: 'senior', hair: { style: 'none', color: '#66554a' }, face: { facialHair: 'beard', facialHairColor: '#c4b9a8', mouth: 'soft' }, outfit: { style: 'gabi', color: '#ded3bb', accent: '#484e58' } }),
  person({ id: 'kidist', name: 'Kidist', skin: '#734a35', hair: { style: 'locs', color: '#231b18', tips: '#a4663a' }, face: { brows: 'arched', mouth: 'grin' }, outfit: { style: 'hoodie', color: '#42645c', accent: '#ead093' }, accessories: [{ kind: 'headphones', color: '#bfa68d' }] }),
  person({ id: 'tadesse', name: 'Tadesse', skin: '#835437', hair: { style: 'short-twists', color: '#30211d' }, face: { nose: 'long', facialHair: 'mustache' }, outfit: { style: 'embroidered-tunic', color: '#f7eddb', accent: '#923d47' } }),
  person({ id: 'almaz', name: 'Almaz', skin: '#a66f50', hair: { style: 'bun', color: '#a79d91' }, face: { brows: 'arched', mouth: 'smile' }, outfit: { style: 'habesha-kemis', color: '#fff6df', accent: '#1d756a' }, accessories: [{ kind: 'earrings', color: '#dca957' }] }),
  person({ id: 'fikru', name: 'Fikru', skin: '#70472f', hair: { style: 'taper-fade', color: '#231c19' }, face: { brows: 'thick', facialHair: 'stubble' }, outfit: { style: 'tee', color: '#b88231' }, accessories: [{ kind: 'cap', color: '#374b39' }] }),
  person({ id: 'liya', name: 'Liya', skin: '#b47d57', hair: { style: 'braids', color: '#38261d' }, face: { mouth: 'grin', freckles: true }, outfit: { style: 'collar', color: '#657eae', accent: '#f3dbb2' }, accessories: [{ kind: 'glasses-square', color: '#643d43' }] }),
  person({ id: 'abdi', name: 'Abdi', skin: '#794e34', hair: { style: 'curly', color: '#241d1a' }, face: { brows: 'soft', facialHair: 'beard' }, outfit: { style: 'jacket', color: '#89483d', accent: '#e8dbc1' } }),
  person({ id: 'makeda', name: 'Makeda', skin: '#694331', hair: { style: 'afro', color: '#362622' }, face: { nose: 'round', mouth: 'smile' }, outfit: { style: 'kuta', color: '#f4eddc', accent: '#81538a' } }),
  person({ id: 'haile', name: 'Haile', skin: '#a06b4d', hair: { style: 'side-part', color: '#665b50' }, face: { facialHair: 'mustache', facialHairColor: '#8f8377' }, outfit: { style: 'sweater', color: '#39495e' }, accessories: [{ kind: 'glasses-round', color: '#bab2a0' }] }),
  person({ id: 'meron', name: 'Meron', skin: '#70452e', hair: { style: 'short-twists', color: '#301e19', tips: '#875437' }, face: { mouth: 'grin' }, accessories: [{ kind: 'earrings' }], outfit: { style: 'jacket', color: '#316858', accent: '#f3dcab' } }),
  person({ id: 'bekele', name: 'Bekele', skin: '#885538', hair: { style: 'buzz', color: '#827875' }, face: { facialHair: 'mustache', facialHairColor: '#655e59' }, outfit: { style: 'gabi', color: '#eee5d4', accent: '#60594c' } }),
  person({ id: 'nahom', name: 'Nahom', skin: '#ab7350', hair: { style: 'high-top', color: '#1e1816' }, face: { mouth: 'grin', nose: 'round' }, outfit: { style: 'hoodie', color: '#c67537', accent: '#f3dfbf' } }),
  person({ id: 'yonas', name: 'Yonas', skin: '#774931', hair: { style: 'short-twists', color: '#241b17' }, face: { facialHair: 'beard' }, outfit: { style: 'kuta', color: '#f4f0e5', accent: '#27745c' } }),
  person({ id: 'rahel', name: 'Rahel', skin: '#a66e4b', hair: { style: 'shuruba', color: '#281b16' }, face: { brows: 'arched', freckles: true }, outfit: { style: 'habesha-kemis', color: '#fbf2dd', accent: '#884462' } }),
  person({ id: 'amanuel', name: 'Amanuel', skin: '#82543d', hair: { style: 'taper-fade', color: '#302420' }, face: { mouth: 'soft', facialHair: 'mustache' }, accessories: [{ kind: 'glasses-round', color: '#69503a' }], outfit: { style: 'sweater', color: '#47627a' } }),
  person({ id: 'hirut', name: 'Hirut', skin: '#69412f', hair: { style: 'bun', color: '#4a3933' }, face: { mouth: 'smile' }, accessories: [{ kind: 'earrings', color: '#d8ad65' }], outfit: { style: 'kuta', color: '#f8f1df', accent: '#aa573e' } }),
  person({ id: 'leo', name: 'Leo', skin: '#d99a6c', hair: { style: 'curly', color: '#5a3320' }, face: { mouth: 'grin' }, outfit: { style: 'tee', color: '#ef5a4c' } }),
  person({ id: 'kai', name: 'Kai', skin: '#e8b48f', hair: { style: 'spiky', color: '#ff8a7a', tips: '#3b6cf0' }, outfit: { style: 'jacket', color: '#2f5fd0', accent: '#f4efe6' } }),
  person({ id: 'nova', name: 'Nova', skin: '#f0c4a2', hair: { style: 'curly', color: '#8fb4ef', tips: '#f4f6ff' }, face: { mouth: 'soft' }, outfit: { style: 'jacket', color: '#f6f2ea', accent: '#ff8a2a' } }),
  person({ id: 'ruby', name: 'Ruby', skin: '#f3c9a8', hair: { style: 'afro', color: '#e0611c', tips: '#f5a43a' }, face: { mouth: 'grin', freckles: true }, outfit: { style: 'jacket', color: '#2448a8', accent: '#f2e6d4' } }),
  person({ id: 'finn', name: 'Finn', skin: '#ebb68d', hair: { style: 'wavy', color: '#b07a3e', tips: '#e3b56c' }, outfit: { style: 'collar', color: '#6b6a3a', accent: '#d9cfae' } }),
  person({ id: 'otto', name: 'Otto', skin: '#f1c8ab', hair: { style: 'spiky', color: '#ecebe6' }, face: { mouth: 'soft', facialHair: 'mustache', facialHairColor: '#e8e3da', brows: 'thick' }, outfit: { style: 'tee', color: '#c8a27a' } }),
  person({ id: 'sam', name: 'Sam', skin: '#e3a47c', hair: { style: 'side-part', color: '#a8562c' }, face: { facialHair: 'stubble' }, outfit: { style: 'collar', color: '#2346a6', accent: '#e9612f' } }),
  person({ id: 'juno', name: 'Juno', skin: '#f0c19c', hair: { style: 'bob', color: '#161418', tips: '#3d7fe8' }, outfit: { style: 'collar', color: '#f2e9d8', accent: '#86b5e8' } }),
  person({ id: 'marcus', name: 'Marcus', skin: '#b5754d', hair: { style: 'short', color: '#3a2418' }, face: { facialHair: 'beard', brows: 'thick' }, accessories: [{ kind: 'glasses-square' }], outfit: { style: 'sweater', color: '#4e5b6e' } }),
  person({ id: 'amara', name: 'Amara', skin: '#7a4a32', hair: { style: 'puffs', color: '#1d1512' }, face: { mouth: 'grin' }, accessories: [{ kind: 'earrings' }], outfit: { style: 'tee', color: '#f2b233' } }),
  person({ id: 'dev', name: 'Dev', skin: '#9c6444', hair: { style: 'quiff', color: '#20160f' }, accessories: [{ kind: 'headphones', color: '#3a3f4b' }], outfit: { style: 'hoodie', color: '#e86a4a', accent: '#fff4e8' } }),
  person({ id: 'ivy', name: 'Ivy', skin: '#f4cdb0', hair: { style: 'long', color: '#c4462a' }, face: { freckles: true, brows: 'arched' }, accessories: [{ kind: 'glasses-round', color: '#7a4b2a' }], outfit: { style: 'sweater', color: '#2f8f7a' } }),
  person({ id: 'theo', name: 'Theo', skin: '#d5976d', hair: { style: 'buzz', color: '#2a1d14' }, face: { mouth: 'grin' }, accessories: [{ kind: 'cap', color: '#25324a' }], outfit: { style: 'tee', color: '#5aa0e6' } }),
  person({ id: 'zara', name: 'Zara', skin: '#8a553a', hair: { style: 'ponytail', color: '#2a1a12' }, face: { brows: 'arched' }, accessories: [{ kind: 'beanie', color: '#e8573e' }], outfit: { style: 'hoodie', color: '#3b3f8f', accent: '#f7d36a' } }),
  person({ id: 'rex', name: 'Rex', skin: '#efc29f', hair: { style: 'mohawk', color: '#ff4fa3' }, accessories: [{ kind: 'sunglasses' }], outfit: { style: 'jacket', color: '#1f1f26', accent: '#f04d6a' } }),
  person({ id: 'hana', name: 'Hana', skin: '#f3cfb4', hair: { style: 'bun', color: '#4a2c1c' }, face: { mouth: 'soft' }, outfit: { style: 'collar', color: '#e98fb0', accent: '#fff6f8' } }),
  person({ id: 'gus', name: 'Gus', skin: '#e9b896', hair: { style: 'none', color: '#8a6a52' }, face: { facialHair: 'beard', facialHairColor: '#9a9590', mouth: 'grin' }, accessories: [{ kind: 'glasses-round' }], outfit: { style: 'sweater', color: '#8a5a3b' } }),
  person({ id: 'ada', name: 'Ada', skin: '#f2c7a6', hair: { style: 'pixie', color: '#3a2a22' }, face: { brows: 'arched' }, accessories: [{ kind: 'earrings', color: '#cfd6e0' }], outfit: { style: 'tee', color: '#8a5cd6' } }),
  person({ id: 'noah', name: 'Noah', skin: '#e6ad86', hair: { style: 'curtains', color: '#6b4428' }, outfit: { style: 'hoodie', color: '#4f8a5a', accent: '#f2efe4' } }),
  person({ id: 'jax', name: 'Jax', skin: '#d9a07a', hair: { style: 'undercut', color: '#d9b45a' }, face: { facialHair: 'stubble', facialHairColor: '#a8803e' }, outfit: { style: 'jacket', color: '#3d3d46', accent: '#ffffff' } }),
  person({ id: 'tariq', name: 'Tariq', skin: '#a8714e', hair: { style: 'top-knot', color: '#1f1612' }, face: { facialHair: 'beard', brows: 'thick' }, outfit: { style: 'collar', color: '#e6dccb', accent: '#c9b994' } }),
  person({ id: 'vic', name: 'Vic', skin: '#efc6a6', hair: { style: 'slick-back', color: '#2c2420' }, face: { mouth: 'soft' }, accessories: [{ kind: 'glasses-square', color: '#1d1d24' }], outfit: { style: 'jacket', color: '#2a3550', accent: '#f6f3ec' } }),
  person({ id: 'lulu', name: 'Lulu', skin: '#f5d0b2', hair: { style: 'pigtails', color: '#f0c45a', tips: '#ff8fb5' }, face: { freckles: true, mouth: 'grin' }, outfit: { style: 'sweater', color: '#ff9e6b' } }),
  person({ id: 'nia', name: 'Nia', skin: '#6e412b', hair: { style: 'braids', color: '#1a1210' }, accessories: [{ kind: 'earrings' }], outfit: { style: 'tee', color: '#2fb3a5' } }),
  person({ id: 'kofi', name: 'Kofi', skin: '#5e3826', hair: { style: 'locs', color: '#24170f', tips: '#c9913f' }, face: { mouth: 'grin' }, outfit: { style: 'hoodie', color: '#f0c03a', accent: '#2b2b33' } }),
  person({ id: 'selam', name: 'Selam', skin: '#8f5d3e', hair: { style: 'shuruba', color: '#1d1411' }, face: { brows: 'arched', mouth: 'smile' }, accessories: [{ kind: 'earrings', color: '#e8b730' }], outfit: { style: 'habesha-kemis', color: '#f7f2e7', accent: '#2f8f5a' } }),
  person({ id: 'abebe', name: 'Abebe', skin: '#9a6545', hair: { style: 'short', color: '#1c1410' }, face: { facialHair: 'beard', brows: 'thick', mouth: 'soft' }, outfit: { style: 'netela', color: '#f6f1e4', accent: '#c8312f' } }),
  person({ id: 'tigist', name: 'Tigist', skin: '#a8714c', hair: { style: 'shuruba', color: '#22150f' }, face: { mouth: 'grin' }, accessories: [{ kind: 'earrings', color: '#e8b730' }], outfit: { style: 'netela', color: '#fbf7ee', accent: '#6a3fb0' } }),
];

// Preserve the definition referenced by previously shared links.
const archivedMei = person({ id: 'mei', name: 'Mei', skin: '#f2c6a0', hair: { style: 'bangs', color: '#1c1a1f' }, face: { mouth: 'smile' }, outfit: { style: 'collar', color: '#2c4fb8' } });

export function getPerson(id: string): PersonDefinition | undefined {
  return people.find((p) => p.id === id) ?? (id === archivedMei.id ? archivedMei : undefined);
}
