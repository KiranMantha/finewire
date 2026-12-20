import { expect, test } from 'vitest';
import { computed, effect, flushSync, signal } from '../src/framework/signals';

test('effects and computeds follow signal writes', () => {
  const n = signal(1);
  const double = computed(() => n() * 2);
  let seen = 0;
  effect(() => { seen = double(); });
  flushSync();
  expect(seen).toBe(2);
  n.set(2);
  expect(seen).toBe(4);
});
