import { expect, test } from 'vitest';
import { batch, effect, flushSync, signal } from '../src/framework/signals';

test('a throwing effect does not stop its neighbours', () => {
  const n = signal(0);
  let seen = 0;
  effect(() => { if (n() === 1) throw new Error('boom'); });
  effect(() => { seen = n(); });
  flushSync();
  expect(() => n.set(1)).toThrow('boom');
  n.set(2);
  expect(seen).toBe(2);
});

test('an effect that writes its own dependency is queued, not re-entered', () => {
  const n = signal(0);
  let depth = 0, max = 0;
  effect(() => {
    max = Math.max(max, ++depth);
    if (n() < 5) n.set(n() + 1);
    depth--;
  });
  flushSync();
  expect(n()).toBe(5);
  expect(max).toBe(1);
});

test('a runaway loop throws and the scheduler keeps working', () => {
  const n = signal(0), on = signal(false);
  effect(() => { if (on()) n.set(n() + 1); });
  flushSync();
  expect(() => on.set(true)).toThrow('effect loop');
  on.set(false);
  const stopped = n();
  n.set(stopped + 1);
  expect(n()).toBe(stopped + 1);
});

test('a new effect runs immediately', () => {
  let ran = false;
  effect(() => { ran = true; });
  expect(ran).toBe(true);
});

test('writes during a first run are applied after it returns', () => {
  const n = signal(0);
  const seen: number[] = [];
  effect(() => { seen.push(n()); });
  batch(() => effect(() => { n.set(1); n.set(2); }));
  expect(seen).toEqual([0, 2]);
});
