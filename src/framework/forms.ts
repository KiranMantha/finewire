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

declare const ROW: unique symbol;

/** A repeating group of fields, made with `fieldArray`. */
export interface ArrayConfig<R> {
  row: Definition<R>;
  // not `value`/`validators`: TypeScript would mistake this for a FieldConfig
  start: Initial<R>[];
  checks: Validator<Values<R>[]>[];
  [ROW]?: R; // type only
}

type Definition<T> = { [K in keyof T]: T[K] | FieldConfig<T[K]> };

/** The plain data of a form: each field array becomes an array of row values. */
export type Values<T> = {
  [K in keyof T]: [T[K]] extends [ArrayConfig<infer R>] ? Values<R>[] : T[K];
};

/** Values to start from. Anything left out, in rows too, takes its initial value. */
export type Initial<T> = {
  [K in keyof T]?: [T[K]] extends [ArrayConfig<infer R>] ? Initial<R>[] : T[K];
};

export interface FieldArray<R> {
  rows: ReadonlySignal<FieldGroup<R>[]>;
  /** Append a row; anything not given starts at its default. */
  push(values?: Initial<R>): void;
  remove(row: FieldGroup<R>): void;
}

/** Fields and their validation: a whole form, or one row of a field array. */
export interface FieldGroup<T> {
  /** A writable signal per field (ready for `formControl`), or a FieldArray. */
  fields: {
    [K in keyof T]: [T[K]] extends [ArrayConfig<infer R>] ? FieldArray<R> : WritableSignal<T[K]>;
  };
  values: ReadonlySignal<Values<T>>;
  /** Invalid fields and their messages ('' if none), shown yet or not. */
  errors: ReadonlySignal<Partial<Record<keyof T, string>>>;
  /** The message to show: empty until a submit has been attempted. */
  error(name: keyof T): string;
  /** Like `error`, but also true for a failed validator that has no message. */
  invalid(name: keyof T): boolean;
  /** True when this group and every row inside it pass. */
  valid: ReadonlySignal<boolean>;
}

export interface Form<T> extends FieldGroup<T> {
  /** True while an async submit handler is running. */
  submitting: ReadonlySignal<boolean>;
  /**
   * Back to the starting values, or to `values` where given (rows included),
   * and hide errors. The starting values themselves do not change.
   */
  reset(values?: Initial<T>): void;
  /** An onsubmit listener that calls `handler` only when the form is valid. */
  submit(handler: (values: Values<T>) => unknown): (event?: Event) => Promise<void>;
}

const isConfig = (entry: unknown): entry is FieldConfig<unknown> =>
  !!entry && typeof entry === 'object' && 'value' in entry &&
  Array.isArray((entry as { validators?: unknown }).validators);

const arrays = new WeakSet<object>();
const isArray = (entry: unknown): entry is ArrayConfig<any> => arrays.has(entry as object);

/**
 * A repeating group: `lines: fieldArray({ item: '', qty: 1 })`. `value` holds the
 * starting rows; `validators` check the list as a whole.
 */
export function fieldArray<R extends Record<string, unknown>>(
  row: Definition<R>,
  // NoInfer: the row alone decides R, so a partial `value` cannot narrow it
  options: { value?: Initial<NoInfer<R>>[]; validators?: Validator<Values<NoInfer<R>>[]>[] } = {},
): ArrayConfig<R> {
  const config: ArrayConfig<R> = { row, start: options.value ?? [], checks: options.validators ?? [] };
  arrays.add(config);
  return config;
}

function createGroup(
  definition: Record<string, unknown>,
  submitted: ReadonlySignal<boolean>,
  given: Record<string, unknown> = {},
) {
  const names = Object.keys(definition);
  const fields: Record<string, any> = {};
  const rules: Record<string, Validator<any>[]> = {};
  const read: Record<string, () => unknown> = {};
  const resets: Array<(to: Record<string, unknown>) => void> = [];
  const lists: ReadonlySignal<ReturnType<typeof createGroup>[]>[] = [];

  for (const name of names) {
    const entry = definition[name];
    if (isArray(entry)) {
      const make = (values?: Record<string, unknown>) => createGroup(entry.row, submitted, values);
      const start = (to: Record<string, unknown>) => ((to[name] ?? entry.start) as Record<string, unknown>[]).map(make);
      const rows = signal(start(given));
      fields[name] = {
        rows: rows.asReadonly(),
        push: (values?: Record<string, unknown>) => rows.set([...rows.peek(), make(values)]),
        remove: (row: unknown) => rows.set(rows.peek().filter((r) => r !== row)),
      };
      rules[name] = entry.checks;
      read[name] = () => rows().map((r) => r.values());
      resets.push((to) => rows.set(start(to)));
      lists.push(rows);
    } else {
      const config = isConfig(entry) ? entry : undefined;
      const initial = config ? config.value : entry;
      const start = (to: Record<string, unknown>) => (to[name] === undefined ? initial : to[name]);
      const field = signal(start(given));
      fields[name] = field;
      if (config) rules[name] = config.validators;
      read[name] = field;
      resets.push((to) => field.set(start(to)));
    }
  }

  const values = computed(() => {
    const out: Record<string, unknown> = {};
    for (const name of names) out[name] = read[name]();
    return out;
  });
  const errors = computed(() => {
    const all = values();
    const out: Record<string, string> = {};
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
  const valid: ReadonlySignal<boolean> = computed(
    () => Object.keys(errors()).length === 0 && lists.every((rows) => rows().every((r) => r.valid())),
  );

  return {
    fields,
    values,
    errors,
    valid,
    error: (name: string): string => (submitted() && errors()[name]) || '',
    invalid: (name: string): boolean => submitted() && name in errors(),
    restore: (to: Record<string, unknown> = {}) => resets.forEach((restore) => restore(to)),
  };
}

export function createForm<T extends Record<string, unknown>>(definition: Definition<T>): Form<T> {
  const submitted = signal(false); // shared with every row, so one submit reveals all
  const submitting = signal(false);
  const group = createGroup(definition, submitted);
  const { restore, ...members } = group;

  return {
    ...(members as unknown as FieldGroup<T>),
    submitting: submitting.asReadonly(),
    reset(to) {
      // `onclick=${form.reset}` passes the event, which is not a set of values
      const given = to instanceof Event ? undefined : (to as Record<string, unknown> | undefined);
      batch(() => {
        restore(given);
        submitted.set(false);
      });
    },
    submit: (handler) => async (event) => {
      event?.preventDefault();
      submitted.set(true);
      if (!group.valid.peek() || submitting.peek()) return;
      submitting.set(true);
      try {
        await handler(group.values.peek() as Values<T>);
      } finally {
        submitting.set(false);
      }
    },
  };
}
