// @vitest-environment happy-dom
import { expect, test } from 'vitest';
import { computed, createRoot, effect, flushSync, getOwner, onCleanup, signal } from '../src/framework/signals';
import { createMemoryHistory, createRouter } from '../src/framework/router';
import { html } from '../src/framework/template';

test('a re-run disposes effects and cleanups from the previous run', () => {
  const n = signal(0), other = signal(0);
  let runs = 0, cleaned = 0;
  const { dispose } = createRoot(() => {
    effect(() => {
      n();
      onCleanup(() => cleaned++);
      effect(() => { other(); runs++; });
    });
  });
  flushSync();
  n.set(1);
  n.set(2);
  flushSync();
  runs = 0;
  other.set(1);
  expect(runs).toBe(1);
  expect(cleaned).toBe(2);
  dispose();
  other.set(2);
  expect(runs).toBe(1);
  expect(cleaned).toBe(3);
});

test('an outer effect runs before the inner one it is about to dispose', () => {
  const user = signal<{ name: string } | null>({ name: 'a' });
  const present = computed(() => !!user());
  const seen: string[] = [];
  createRoot(() => {
    effect(() => {
      if (present()) effect(() => { seen.push(user()!.name); });
    });
  });
  flushSync();
  user.set(null);
  expect(seen).toEqual(['a']);
});

test('a page stays reactive when only its params change', async () => {
  const count = signal(0);
  const history = createMemoryHistory('/u/1');
  const el = document.createElement('div');
  const router = createRouter(
    [{ pattern: '/u/:id', name: 'u', page: (ctx) => html`<p>${() => ctx.params().id}:${() => count()}</p>` }],
    { history },
  );
  const app = router.mount(el);
  await Promise.resolve();
  router.navigate('/u/2');
  count.set(5);
  expect(el.textContent).toBe('2:5');
  app.dispose();
});

test('a disposed scope is released by its parent', () => {
  createRoot(() => {
    const parent = getOwner() as { children: Set<unknown> };
    createRoot((dispose) => dispose());
    expect(parent.children.size).toBe(0);
  });
});

test('a disposed computed stops recomputing with its sources', () => {
  const n = signal(1);
  let runs = 0;
  let double!: () => number;
  const { dispose } = createRoot(() => {
    double = computed(() => { runs++; return n() * 2; });
    effect(() => { double(); });
  });
  dispose();
  const source = n as unknown as { (): number };
  n.set(2);
  expect(runs).toBe(1);
  expect(double()).toBe(4);
  expect(source()).toBe(2);
});
