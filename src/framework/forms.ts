/**
 * finewire/forms — signal-driven form state on top of two-way binding.
 */

import { batch, computed, signal, type ReadonlySignal, type WritableSignal } from './signals.ts';

/** Return a message when the value is invalid, nothing when it is fine. */
export type Validators<T> = {
  [K in keyof T]?: (value: T[K], values: T) => string | null | undefined | false;
};

export interface Form<T> {
  /** One writable signal per field, ready for `formControl`. */
  fields: { [K in keyof T]: WritableSignal<T[K]> };
  values: ReadonlySignal<T>;
  /** Every current error, whether or not it should be shown yet. */
  errors: ReadonlySignal<Partial<Record<keyof T, string>>>;
  /** The message to show: empty until a submit has been attempted. */
  error(name: keyof T): string;
  valid: ReadonlySignal<boolean>;
  /** True while an async submit handler is running. */
  submitting: ReadonlySignal<boolean>;
  reset(): void;
  /** An onsubmit listener that calls `handler` only when the form is valid. */
  submit(handler: (values: T) => unknown): (event?: Event) => Promise<void>;
}

export function createForm<T extends Record<string, unknown>>(
  initial: T,
  validators: Validators<T> = {},
): Form<T> {
  const names = Object.keys(initial) as (keyof T)[];
  const fields = {} as Form<T>['fields'];
  for (const name of names) fields[name] = signal(initial[name]);

  const values = computed(() => {
    const out = {} as T;
    for (const name of names) out[name] = fields[name]();
    return out;
  });
  const errors = computed(() => {
    const all = values();
    const out: Partial<Record<keyof T, string>> = {};
    for (const name of names) {
      const message = validators[name]?.(all[name], all);
      if (message) out[name] = message;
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
