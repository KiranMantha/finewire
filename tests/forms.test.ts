// @vitest-environment jsdom
import { expect, test } from 'vitest';
import { component, For, mount } from '../src/framework/component';
import { signal } from '../src/framework/signals';
import { html } from '../src/framework/template';

const show = (view: ReturnType<typeof component>) => {
  const el = document.body.appendChild(document.createElement('div'));
  mount(view(), el);
  return el;
};
const $ = <T extends Element = HTMLInputElement>(el: Element, s: string) => el.querySelector(s) as T;

test('value and checked bindings drive every kind of control', () => {
  const s = signal('a'), on = signal(true), n = signal(5);
  const el = show(component(() => html`
    <input id="t" value=${s} />
    <textarea value=${s}></textarea>
    <input id="c" type="checkbox" checked=${on} />
    <input id="ra" type="radio" name="r" value="a" checked=${() => s() === 'a'} />
    <input id="rb" type="radio" name="r" value="b" checked=${() => s() === 'b'} />
    <input id="n" type="range" min="0" max="500" value=${n} />
    <select value=${s}><option value="a">a</option><option value="b">b</option></select>
    <input id="d" disabled=${on} readonly=${on} />
  `));
  s.set('b'); on.set(false); n.set(300);
  expect($(el, '#t').value).toBe('b');
  expect($(el, 'textarea').value).toBe('b');
  expect($(el, '#c').checked).toBe(false);
  expect($(el, '#rb').checked).toBe(true);
  expect($(el, '#n').value).toBe('300');
  expect($(el, 'select').value).toBe('b');
  expect($(el, '#d').disabled).toBe(false);
  expect($(el, '#d').readOnly).toBe(false);
});

test('an undefined value leaves a text input empty', () => {
  const el = show(component(() => html`<input value=${signal(undefined)} />`));
  expect($(el, 'input').value).toBe('');
});

test('submit handlers receive the form', () => {
  let sent = 0;
  const el = show(component(() => html`<form onsubmit=${(e: Event) => { e.preventDefault(); sent++; }}><button>go</button></form>`));
  $(el, 'button').click();
  expect(sent).toBe(1);
});
