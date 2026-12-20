// @vitest-environment happy-dom
import { expect, test } from 'vitest';
import { component, For, mount, Show } from '../src/framework/component';
import { signal } from '../src/framework/signals';
import { html } from '../src/framework/template';

const setup = () => document.body.appendChild(document.createElement('div'));

test('content is in the DOM as soon as it is mounted', () => {
  const el = setup();
  mount(component(() => html`<p>${() => 'hi'}</p>`)(), el);
  expect(el.textContent).toBe('hi');
});

test('root-level content that was hidden does not come back on a list update', () => {
  const el = setup();
  const open = signal(true);
  const ids = signal([1, 2]);
  const Row = component<{ id: number }>(({ id }) => html`${Show(open, () => html`<b>${id}</b>`)}`);
  mount(component(() => html`<div>${For(ids, (i) => i, (id) => Row({ id }))}</div>`)(), el);
  open.set(false);
  ids.set([2, 1]);
  expect(el.textContent).toBe('');
  open.set(true);
  expect(el.textContent).toBe('21');
  ids.set([1]);
  expect(el.textContent).toBe('1');
});
