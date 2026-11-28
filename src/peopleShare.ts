import { PERSON_MATERIALS, isMood, isState, validatePerson, type AvatarMood, type AvatarState, type PersonDefinition, type PersonMaterial } from "./core";
import { getPerson } from "./examples";

/**
 * Links that open the People page on a person, read and written in the browser:
 *
 *   ?person=mei              one of the cast, by id
 *   &pdef=…                  a whole person, as base64url JSON (raw JSON works too), validated
 *   &state=done              any built-in avatar state
 *   &mood=happy              any avatar emotion
 *   &material=porcelain         flat, porcelain or paper
 *   #/people
 *
 * `pdef` and `person` are their own names, so a link to the editor and a link to a person never
 * read each other's avatar.
 */
export interface SharedPerson {
  definition?: PersonDefinition;
  state?: AvatarState;
  mood?: AvatarMood;
  material?: PersonMaterial;
  problem?: string;
}

function encode(definition: PersonDefinition): string {
  const bytes = new TextEncoder().encode(JSON.stringify(definition));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decode(value: string): PersonDefinition | string {
  let json = value.trim();
  if (!json.startsWith("{")) {
    try {
      const binary = atob(json.replace(/-/g, "+").replace(/_/g, "/"));
      json = new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
    } catch {
      return "The link’s person isn’t valid base64url or JSON.";
    }
  }
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return "The link’s person isn’t valid JSON.";
  }
  const result = validatePerson(raw);
  return result.ok ? result.value : `The link’s person isn’t valid: ${result.errors.join("; ")}`;
}

export function readPersonShare(search: string): SharedPerson {
  const params = new URLSearchParams(search);
  const shared: SharedPerson = {};
  const pdef = params.get("pdef");
  if (pdef) {
    const decoded = decode(pdef);
    if (typeof decoded === "string") shared.problem = decoded;
    else shared.definition = decoded;
  }
  const id = params.get("person")?.trim();
  if (!shared.definition && id) {
    const cast = getPerson(id);
    if (cast) shared.definition = cast;
    else shared.problem ??= `There is no person called “${id}” in the cast.`;
  }
  const state = params.get("state")?.trim();
  if (isState(state)) shared.state = state;
  const mood = params.get("mood")?.trim();
  if (isMood(mood)) shared.mood = mood;
  const material = params.get("material")?.trim().toLowerCase();
  if ((PERSON_MATERIALS as readonly string[]).includes(material ?? "")) shared.material = material as PersonMaterial;
  if (material === "fluffy") shared.material = "porcelain";
  if (material === "comic") shared.material = "paper";
  return shared;
}

/** A link to `definition` in this finish, state and mood: the cast by id when it is unchanged, else the whole person. */
export function personLink(base: string, definition: PersonDefinition, look: { state: AvatarState; mood: AvatarMood; material: PersonMaterial }): string {
  const params = new URLSearchParams();
  const cast = getPerson(definition.id);
  if (cast && JSON.stringify(cast) === JSON.stringify(definition)) params.set("person", definition.id);
  else params.set("pdef", encode(definition));
  if (look.state !== "idle") params.set("state", look.state);
  if (look.mood !== "neutral") params.set("mood", look.mood);
  if (look.material !== "flat") params.set("material", look.material);
  return `${base}?${params}#/people`;
}

/** True when the query asks for a person, so the page should take it and then tidy the address. */
export function hasPersonShare(search: string): boolean {
  const params = new URLSearchParams(search);
  return params.has("pdef") || params.has("person");
}
