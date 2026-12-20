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
