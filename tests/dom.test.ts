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

test('a nested root component moves with all of its content', () => {
  const el = setup();
  const label = signal('a');
  const ids = signal([1, 2]);
  const Inner = component<{ id: number }>(({ id }) => html`${() => html`<b>${label}${id}</b>`}`);
  const Row = component<{ id: number }>(({ id }) => html`${Inner({ id })}`);
  mount(component(() => html`<div>${For(ids, (i) => i, (id) => Row({ id }))}</div>`)(), el);
  label.set('x');
  ids.set([2, 1]);
  expect(el.textContent).toBe('x2x1');
  ids.set([2]);
  expect(el.textContent).toBe('x2');
});

test('a cached instance keeps updating while hidden', () => {
  const el = setup();
  const on = signal(true);
  const n = signal(1);
  const card = component(() => html`${() => n()}`)();
  mount(component(() => html`<div>${() => (on() ? card : null)}</div>`)(), el);
  on.set(false);
  n.set(2);
  on.set(true);
  expect(el.textContent).toBe('2');
});

test('a focused input keeps focus when the list changes', () => {
  const el = setup();
  const ids = signal([1, 2]);
  mount(component(() => html`<div>${For(ids, (i) => i, (id) => html`<input id=${'i' + id}>`)}</div>`)(), el);
  const input = el.querySelector<HTMLInputElement>('#i1')!;
  input.focus();
  ids.set([1, 2, 3]);
  expect(document.activeElement).toBe(input);
  ids.set([3, 2, 1]);
  expect(document.activeElement).toBe(input);
  expect([...el.querySelectorAll('input')].map((i) => i.id)).toEqual(['i3', 'i2', 'i1']);
});

test('property names keep their case; events use on* attributes', () => {
  const el = setup();
  let heard = 0;
  mount(component(() => html`<p .innerHTML=${'<i>x</i>'} onmyevent=${() => heard++}></p>`)(), el);
  const p = el.querySelector('p')!;
  p.dispatchEvent(new Event('myevent'));
  expect(p.innerHTML).toBe('<i>x</i>');
  expect(heard).toBe(1);
});

test('onMount does not run for a component disposed before it mounted', async () => {
  let ran = false;
  component((_, { onMount }) => {
    onMount(() => { ran = true; });
    return html`<p></p>`;
  })().dispose();
  await Promise.resolve();
  expect(ran).toBe(false);
});

test('the removed @ syntax is reported', () => {
  expect(() => mount(component(() => html`<button @click=${() => {}}></button>`)(), setup())).toThrow('use onclick');
});
