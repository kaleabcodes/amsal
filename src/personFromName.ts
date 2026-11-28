import { generatePerson } from './core/person/generate';
import { hashString } from './core/motion';
import type { PersonDefinition } from './core/person/types';

export function personFromName(input: string): PersonDefinition | null {
  const name = input.trim().replace(/\s+/gu, ' ').normalize('NFC');
  if (!name || name.length > 48) return null;

  const seed = hashString(name.toLowerCase());
  return generatePerson(seed, name, `name-${seed.toString(36)}`);
}
