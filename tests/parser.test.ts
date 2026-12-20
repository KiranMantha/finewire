// @vitest-environment jsdom
// jsdom parses like a browser (happy-dom does not move content out of tables)
import { expect, test } from 'vitest';
import { component, For, mount } from '../src/framework/component';
import { signal } from '../src/framework/signals';
import { html } from '../src/framework/template';

const show = (view: ReturnType<typeof component>) => {
  const el = document.body.appendChild(document.createElement('div'));
  mount(view(), el);
  return el;
};

test('rows and cells render inside their table', () => {
  const ids = signal([1, 2]);
  const el = show(component(() => html`<table><tbody>${For(ids, (i) => i, (i) => html`<tr>${html`<td>${i}</td>`}</tr>`)}</tbody></table>`));
  const rows = () => [...el.querySelectorAll('table > tbody > tr > td')].map((td) => td.textContent);
  expect(rows()).toEqual(['1', '2']);
  ids.set([2, 3]);
  expect(rows()).toEqual(['2', '3']);
});

test('holes in raw-text elements and comments are unaffected', () => {
  const el = show(component(() => html`<textarea>${'a'}</textarea><!-- ${'b'} --><p title="x > ${'c'}">${'d'}</p>`));
  expect(el.querySelector('textarea')!.textContent).toBe('a');
  expect(el.querySelector('p')!.title).toBe('x > c');
  expect(el.querySelector('p')!.textContent).toBe('d');
});

test('a select takes a list of options and selects the bound value', () => {
  const colors = signal(['red', 'green']);
  const el = show(component(() => html`<select value=${'green'}>${For(colors, (c) => c, (c) => html`<option value=${c}>${c}</option>`)}</select>`));
  const select = el.querySelector('select')!;
  expect(select.value).toBe('green');
  colors.set(['red', 'green', 'blue']);
  expect([...select.options].map((o) => o.text)).toEqual(['red', 'green', 'blue']);
  expect(select.value).toBe('green');
});
