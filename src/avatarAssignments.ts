import { HAIR_STYLES, OUTFIT_STYLES, type PersonDefinition } from './core';
import { people } from './examples';
import { personFromName } from './personFromName';
import { CLOTH, SKINS } from './studio/look';

// These four choices remain visible regardless of facial expression or hair dye.
export function appearanceKey(person: PersonDefinition): string {
  return [person.skin, person.hair.style, person.outfit.style, person.outfit.color].join('|');
}

const presets = new Set(people.map(appearanceKey));

export function* candidates(base: PersonDefinition) {
  const count = SKINS.length * HAIR_STYLES.length * OUTFIT_STYLES.length * CLOTH.length;
  const start = ((SKINS.indexOf(base.skin) * HAIR_STYLES.length + HAIR_STYLES.indexOf(base.hair.style))
    * OUTFIT_STYLES.length + OUTFIT_STYLES.indexOf(base.outfit.style)) * CLOTH.length + CLOTH.indexOf(base.outfit.color);

  for (let attempt = 0; attempt < count; attempt++) {
    // Step backwards through the whole palette, starting at the original design.
    let slot = (start - attempt + count) % count;
    const color = CLOTH[slot % CLOTH.length];
    slot = Math.floor(slot / CLOTH.length);
    const outfit = OUTFIT_STYLES[slot % OUTFIT_STYLES.length];
    slot = Math.floor(slot / OUTFIT_STYLES.length);
    const hair = HAIR_STYLES[slot % HAIR_STYLES.length];
    const skin = SKINS[Math.floor(slot / HAIR_STYLES.length)];
    const person = attempt === 0 ? base : {
      ...base, id: `${base.id}-${attempt.toString(36)}`, skin,
      hair: { ...base.hair, style: hair }, outfit: { ...base.outfit, style: outfit, color },
    };
    if (!presets.has(appearanceKey(person))) yield person;
  }
}

let connection: Promise<IDBDatabase> | undefined;

/** The database's name before the project was renamed Amsal; its reservations are moved over once. */
const LEGACY_DB = 'kinfigure-avatars';

/** Open the old database only if it exists (opening a missing one would create it). */
function openLegacy(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    const request = indexedDB.open(LEGACY_DB);
    request.onupgradeneeded = () => request.transaction?.abort();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
}

/** Copy every name the old database reserved, keeping any the new one already has, then delete it. */
async function moveLegacyAssignments(db: IDBDatabase) {
  const legacy = await openLegacy();
  if (!legacy) return;
  try {
    if (!legacy.objectStoreNames.contains('assignments')) return;
    const rows = await new Promise<unknown[]>((resolve, reject) => {
      const request = legacy.transaction('assignments').objectStore('assignments').getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('assignments', 'readwrite');
      const store = tx.objectStore('assignments');
      for (const row of rows) {
        // add() fails on a name or appearance that's already taken; skip that one, keep the rest.
        const request = store.add(row);
        request.onerror = (event) => {
          event.preventDefault();
          event.stopPropagation();
        };
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    legacy.close();
  }
  indexedDB.deleteDatabase(LEGACY_DB);
}

function openAssignments() {
  if (!connection) {
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('amsal-avatars', 1);
      request.onupgradeneeded = () => {
        const store = request.result.createObjectStore('assignments', { keyPath: 'name' });
        store.createIndex('appearance', 'appearance', { unique: true });
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => { db.close(); connection = undefined; };
        db.onclose = () => { connection = undefined; };
        // A failed move only loses old reservations; the new database still works.
        moveLegacyAssignments(db).catch(() => {}).finally(() => resolve(db));
      };
    }).catch((error) => { connection = undefined; throw error; });
  }
  return connection;
}

export async function assignedAvatar(input: string): Promise<PersonDefinition | null> {
  const base = personFromName(input);
  if (!base) return null;
  const name = base.name.toLowerCase();
  const db = await openAssignments();
  return new Promise((resolve, reject) => {
    // Read and reserve inside one write transaction, including when two tabs generate at once.
    const tx = db.transaction('assignments', 'readwrite');
    const store = tx.objectStore('assignments');
    let chosen: PersonDefinition;
    let exhausted = false;
    tx.oncomplete = () => resolve(chosen);
    tx.onabort = () => reject(new Error(exhausted
      ? 'All available avatar combinations have been assigned in this browser.'
      : 'Amsal could not save a unique avatar in this browser.'));

    const existing = store.get(name);
    existing.onsuccess = () => {
      if (existing.result) {
        chosen = { ...existing.result.person, name: base.name };
        return;
      }
      const options = candidates(base);
      const reserve = () => {
        const next = options.next();
        if (next.done) {
          exhausted = true;
          tx.abort();
          return;
        }
        const person = next.value;
        const appearance = appearanceKey(person);
        const lookup = store.index('appearance').getKey(appearance);
        lookup.onsuccess = () => {
          if (lookup.result !== undefined) { reserve(); return; }
          chosen = person;
          store.add({ name, appearance, person });
        };
      };
      reserve();
    };
  });
}
