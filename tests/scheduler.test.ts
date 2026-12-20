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
