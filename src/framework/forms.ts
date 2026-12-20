/**
 * finewire/forms — signal-driven form state on top of two-way binding.
 */

import { batch, computed, signal, type ReadonlySignal, type WritableSignal } from './signals.ts';

/** What a validator sees: its own field, plus every value for cross-field rules. */
export interface Control<V> {
  value: V;
  values: Record<string, any>;
}

/** `true` is valid. `false` is invalid; a string is invalid with that message. */
export type Validator<V> = (control: Control<V>) => boolean | string;

/** A field with rules. A field without them is written as its bare value. */
export interface FieldConfig<V> {
  value: V;
  validators: Validator<V>[];
}

export interface Form<T> {
  /** One writable signal per field, ready for `formControl`. */
  fields: { [K in keyof T]: WritableSignal<T[K]> };
  values: ReadonlySignal<T>;
  /** Invalid fields and their messages ('' if none), shown yet or not. */
  errors: ReadonlySignal<Partial<Record<keyof T, string>>>;
  /** The message to show: empty until a submit has been attempted. */
  error(name: keyof T): string;
  /** Like `error`, but also true for a failed validator that has no message. */
  invalid(name: keyof T): boolean;
  valid: ReadonlySignal<boolean>;
  /** True while an async submit handler is running. */
  submitting: ReadonlySignal<boolean>;
  reset(): void;
  /** An onsubmit listener that calls `handler` only when the form is valid. */
  submit(handler: (values: T) => unknown): (event?: Event) => Promise<void>;
}

const isConfig = (entry: unknown): entry is FieldConfig<unknown> =>
  !!entry && typeof entry === 'object' && 'value' in entry &&
  Array.isArray((entry as { validators?: unknown }).validators);

export function createForm<T extends Record<string, unknown>>(
  definition: { [K in keyof T]: T[K] | FieldConfig<T[K]> },
): Form<T> {
  const names = Object.keys(definition) as (keyof T)[];
  const fields = {} as Form<T>['fields'];
  const initial = {} as T;
  const rules: { [K in keyof T]?: Validator<T[K]>[] } = {};
  for (const name of names) {
    const entry = definition[name];
    if (isConfig(entry)) {
      initial[name] = entry.value as T[typeof name];
      rules[name] = entry.validators as Validator<T[typeof name]>[];
    } else {
      initial[name] = entry as T[typeof name];
    }
    fields[name] = signal(initial[name]);
  }

  const values = computed(() => {
    const out = {} as T;
    for (const name of names) out[name] = fields[name]();
    return out;
  });
  const errors = computed(() => {
    const all = values();
    const out: Partial<Record<keyof T, string>> = {};
    for (const name of names) {
      for (const validate of rules[name] ?? []) {
        const result = validate({ value: all[name], values: all });
        if (result === true) continue;
        out[name] = result || '';
        break; // the first failing rule wins
      }
    }
    return out;
  });
  const valid = computed(() => Object.keys(errors()).length === 0);
  const submitted = signal(false);
  const submitting = signal(false);

  return {
    fields,
    values,
    errors,
    valid,
    submitting: submitting.asReadonly(),
    error: (name) => (submitted() && errors()[name]) || '',
    invalid: (name) => submitted() && name in errors(),
    reset() {
      batch(() => {
        for (const name of names) fields[name].set(initial[name]);
        submitted.set(false);
      });
    },
    submit: (handler) => async (event) => {
      event?.preventDefault();
      submitted.set(true);
      if (!valid.peek() || submitting.peek()) return;
      submitting.set(true);
      try {
        await handler(values.peek());
      } finally {
        submitting.set(false);
      }
    },
  };
}
