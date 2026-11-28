/**
 * `<amsal-person>`: a live person in any HTML page, no framework or build step.
 *
 *   <script type="module" src="https://unpkg.com/amsal-avatars/lib/element.js"></script>
 *   <amsal-person preset="dawit" state="working" mood="happy" follow-pointer style="width: 160px"></amsal-person>
 *   <amsal-person src="/avatars/kai.json"></amsal-person>
 *   <amsal-person person='{"version":1,"kind":"person",…}'></amsal-person>
 *
 * Attributes: `person` (a definition as JSON), `src` (a URL to one), `preset` (a ready-made person's
 * id), `state`, `mood`, `material`, `label`, `follow-pointer`, `still`, `reduced-motion`
 * ("true", "false" or "system") and `expression` (face controls as JSON, e.g.
 * `expression='{"eyeBlinkRight":1}'`). Each can change later and the person follows. Properties:
 * `definition` (set an object directly), plus `state` and `mood`.
 * It fires `amsal-error` (detail: the problems) when the person can't be loaded.
 */
import { mountPerson, type MountedPerson, type PersonOptions } from './core/dom/person.ts';
import { getPerson } from './core/person/examples.ts';
import { PERSON_MATERIALS, type PersonMaterial } from './core/person/render.ts';
import type { PersonDefinition } from './core/person/types.ts';
import { validatePerson } from './core/person/validate.ts';
import { validateExpression, type FaceExpression } from './core/person/expression.ts';
import { isMood, isState } from './core/motion.ts';

const ATTRIBUTES = ['person', 'src', 'preset', 'state', 'mood', 'material', 'label', 'follow-pointer', 'still', 'reduced-motion', 'expression'] as const;

// Server rendering (Node, Next.js) has no custom elements: define the class only where it can exist.
const Base: typeof HTMLElement = typeof HTMLElement === 'undefined' ? (class {} as typeof HTMLElement) : HTMLElement;

export class AmsalPersonElement extends Base {
  static observedAttributes = [...ATTRIBUTES];

  #mounted: MountedPerson | null = null;
  #definition: PersonDefinition | null = null;
  #given: PersonDefinition | null = null;
  #loading: AbortController | null = null;
  /** Set once connected: attribute callbacks that come before (while the element upgrades) are covered by the first load. */
  #ready = false;

  /** The person shown. Setting it wins over the `person`, `src` and `preset` attributes. */
  get definition(): PersonDefinition | null {
    return this.#definition;
  }
  set definition(value: unknown) {
    const result = validatePerson(value);
    if (!result.ok) {
      this.#fail(result.errors);
      return;
    }
    this.#given = result.value;
    this.#show(result.value);
  }

  get state(): string {
    return this.getAttribute('state') ?? 'idle';
  }
  set state(value: string) {
    this.setAttribute('state', value);
  }
  get mood(): string {
    return this.getAttribute('mood') ?? 'neutral';
  }
  set mood(value: string) {
    this.setAttribute('mood', value);
  }

  connectedCallback() {
    if (!this.style.display) this.style.display = 'block';
    if (!this.style.aspectRatio) this.style.aspectRatio = '1 / 1';
    this.#ready = true;
    this.#load();
  }

  disconnectedCallback() {
    this.#ready = false;
    this.#loading?.abort();
    this.#loading = null;
    this.#mounted?.destroy();
    this.#mounted = null;
  }

  attributeChangedCallback(name: string, before: string | null, after: string | null) {
    if (before === after || !this.#ready) return;
    if (name === 'person' || name === 'src' || name === 'preset') this.#load();
    else this.#mounted?.update(this.#options());
  }

  #options(): Omit<PersonOptions, 'definition'> {
    const state = this.getAttribute('state');
    const mood = this.getAttribute('mood');
    const material = this.getAttribute('material');
    const reduced = this.getAttribute('reduced-motion');
    const label = this.getAttribute('label');
    const expression = this.#expression();
    return {
      state: state && isState(state) ? state : 'idle',
      mood: mood && isMood(mood) ? mood : 'neutral',
      material: material && (PERSON_MATERIALS as readonly string[]).includes(material) ? (material as PersonMaterial) : 'flat',
      followPointer: this.hasAttribute('follow-pointer'),
      still: this.hasAttribute('still'),
      reducedMotion: reduced === 'true' ? true : reduced === 'false' ? false : 'system',
      ...(label !== null ? { label } : {}),
      ...(expression ? { expression } : {}),
    };
  }

  /** The `expression` attribute's face controls, or nothing (with an amsal-error) if it isn't valid. */
  #expression(): FaceExpression | undefined {
    const raw = this.getAttribute('expression');
    if (raw === null || raw.trim() === '') return undefined;
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      this.#fail(['the expression attribute isn’t JSON']);
      return undefined;
    }
    const result = validateExpression(parsed);
    if (result.ok) return result.value;
    this.#fail(result.errors);
    return undefined;
  }

  #show(definition: PersonDefinition) {
    this.#definition = definition;
    const options = { ...this.#options(), definition };
    if (this.#mounted) this.#mounted.update(options);
    else this.#mounted = mountPerson(this, options);
  }

  #fail(errors: string[]) {
    this.dispatchEvent(new CustomEvent('amsal-error', { detail: errors }));
    console.error(`amsal-person: ${errors.join('; ')}`);
  }

  #load() {
    this.#loading?.abort();
    this.#loading = null;
    if (this.#given) return this.#show(this.#given);

    const inline = this.getAttribute('person');
    if (inline !== null) {
      let raw: unknown;
      try {
        raw = JSON.parse(inline);
      } catch {
        return this.#fail(['the person attribute isn’t JSON']);
      }
      const result = validatePerson(raw);
      return result.ok ? this.#show(result.value) : this.#fail(result.errors);
    }

    const src = this.getAttribute('src');
    if (src) {
      const loading = new AbortController();
      this.#loading = loading;
      fetch(src, { signal: loading.signal })
        .then((response) => {
          if (!response.ok) throw new Error(`${src}: HTTP ${response.status}`);
          return response.json();
        })
        .then((raw: unknown) => {
          if (loading.signal.aborted) return;
          const result = validatePerson(raw);
          if (result.ok) this.#show(result.value);
          else this.#fail(result.errors);
        })
        .catch((error: unknown) => {
          if (!loading.signal.aborted) this.#fail([error instanceof Error ? error.message : String(error)]);
        });
      return;
    }

    const preset = this.getAttribute('preset');
    const found = getPerson(preset ?? 'dawit');
    if (found) this.#show(found);
    else this.#fail([`no ready-made person "${preset}"`]);
  }
}

if (typeof customElements !== 'undefined' && !customElements.get('amsal-person')) customElements.define('amsal-person', AmsalPersonElement);

declare global {
  interface HTMLElementTagNameMap {
    'amsal-person': AmsalPersonElement;
  }
}
