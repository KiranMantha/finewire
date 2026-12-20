// @vitest-environment happy-dom
import { expect, test, vi } from 'vitest';
import { createBrowserHistory, createMemoryHistory, createRouter, type RouteDef } from '../src/framework/router';
import { signal } from '../src/framework/signals';
import { html } from '../src/framework/template';

const page: RouteDef['page'] = (ctx) => html`<p>${() => ctx.params().id}</p>`;
const user = (extra: Partial<RouteDef> = {}): RouteDef => ({ pattern: '/u/:id', name: 'u', page, ...extra });
const start = (route: RouteDef, url: string) => {
  const el = document.createElement('div');
  const router = createRouter([route], { history: createMemoryHistory(url) });
  return { el, router, app: router.mount(el) };
};
const tick = () => new Promise((r) => setTimeout(r));

test('a #fragment does not affect matching', () => {
  expect(start(user(), '/u/1#top').el.textContent).toBe('1');
});

test('a malformed escape in the URL does not throw', () => {
  expect(start(user(), '/u/%E0').el.textContent).toBe('%E0');
});

test('a rejected async guard leaves the loading view and reports the error', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const { el } = start(user({
    guard: { mode: 'async', run: () => Promise.reject(new Error('down')) },
    loading: () => html`<i>loading</i>`,
  }), '/u/1');
  await tick();
  expect(el.textContent).toBe('');
  expect(log).toHaveBeenCalled();
  log.mockRestore();
});

test('an async-guarded page is not remounted when only params change', async () => {
  let mounts = 0;
  const { el, router } = start(user({
    page: (ctx) => { mounts++; return page(ctx, undefined as never); },
    guard: { mode: 'async', run: async () => true },
    loading: () => html`<i>loading</i>`,
  }), '/u/1');
  await tick();
  router.navigate('/u/2');
  expect(el.textContent).toBe('loading');
  await tick();
  expect(el.textContent).toBe('2');
  expect(mounts).toBe(1);
});

test('dispose removes the popstate listener, and mount adds it back', () => {
  const remove = vi.spyOn(window, 'removeEventListener');
  const router = createRouter([user()], { history: createBrowserHistory() });
  const el = document.createElement('div');
  router.mount(el).dispose();
  expect(remove.mock.calls.some(([type]) => type === 'popstate')).toBe(true);
  history.pushState(null, '', '/u/7');
  router.mount(el);
  expect(el.textContent).toBe('7');
  remove.mockRestore();
});

test('browser history does not stack an entry for the current URL', () => {
  const push = vi.spyOn(window.history, 'pushState');
  const h = createBrowserHistory();
  h.push('/same?q=1');
  h.push('/same?q=1');
  h.push('/same?q=1#part');
  h.push('/same?q=1#part');
  expect(push).toHaveBeenCalledTimes(2);
  push.mockRestore();
});
