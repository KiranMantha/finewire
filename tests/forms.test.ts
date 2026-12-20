// @vitest-environment jsdom
import { expect, test } from 'vitest';
import { component, For, mount } from '../src/framework/component';
import { createForm, fieldArray } from '../src/framework/forms';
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

const type = (el: HTMLInputElement | HTMLTextAreaElement, value: string) => {
  el.value = value;
  el.dispatchEvent(new Event('input'));
};
const choose = (el: Element) => el.dispatchEvent(new Event('change'));

test('model binds text, textarea and number controls both ways', () => {
  const s = signal('a'), n = signal(1);
  const el = show(component(() => html`<input id="t" model=${s} /><textarea model=${s}></textarea><input id="n" type="number" model=${n} />`));
  type($(el, 'textarea'), 'typed');
  expect(s()).toBe('typed');
  expect($(el, '#t').value).toBe('typed');
  type($(el, '#n'), '42');
  expect(n()).toBe(42);
  type($(el, '#n'), '');
  expect(n()).toBeNaN();
  n.set(7);
  expect($(el, '#n').value).toBe('7');
});

test('model binds checkboxes and radios', () => {
  const on = signal(false), pick = signal('a');
  const el = show(component(() => html`<input id="c" type="checkbox" model=${on} />
    <input id="a" type="radio" name="m" value="a" model=${pick} />
    <input id="b" type="radio" name="m" value=${'b'} model=${pick} />`));
  expect($(el, '#a').checked).toBe(true);
  $(el, '#c').click();
  $(el, '#b').click();
  expect(on()).toBe(true);
  expect(pick()).toBe('b');
  pick.set('a');
  expect($(el, '#a').checked).toBe(true);
});

test('model binds selects, including options that arrive later', async () => {
  const one = signal('b'), many = signal(['a']), options = signal<string[]>([]);
  const list = () => For(options, (o) => o, (o) => html`<option value=${o}>${o}</option>`);
  const el = show(component(() => html`<select id="one" model=${one}>${list()}</select><select id="many" multiple model=${many}>${list()}</select>`));
  options.set(['a', 'b', 'c']);
  await Promise.resolve();
  const single = $<HTMLSelectElement>(el, '#one');
  const multi = $<HTMLSelectElement>(el, '#many');
  expect(single.value).toBe('b');
  expect(Array.from(multi.selectedOptions, (o) => o.value)).toEqual(['a']);
  single.value = 'c';
  choose(single);
  multi.options[2].selected = true;
  choose(multi);
  expect(one()).toBe('c');
  expect(many()).toEqual(['a', 'c']);
});

test('model rejects a read-only value', () => {
  expect(() => show(component(() => html`<input model=${() => 'x'} />`))).toThrow('writable signal');
});

test('createForm validates, submits once and resets', async () => {
  const sent: unknown[] = [];
  let finish!: () => void;
  const form = createForm({
    name: { value: '', validators: [(c) => !!c.value || 'Name is required'] },
    age: { value: 0, validators: [(c) => c.value >= 18 || 'Must be 18 or over'] },
    agree: false,
  });
  const el = show(component(() => html`<form onsubmit=${form.submit((v) => { sent.push(v); return new Promise<void>((r) => (finish = r)); })}>
    <input id="name" formControl=${form.fields.name} />
    <input id="age" type="number" formControl=${form.fields.age} />
    <input id="agree" type="checkbox" formControl=${form.fields.agree} />
    <p>${() => form.error('name')}</p>
    <button disabled=${form.submitting}>Send</button>
  </form>`));
  const message = () => el.querySelector('p')!.textContent;
  expect(message()).toBe('');
  $(el, 'button').click();
  expect(message()).toBe('Name is required');
  expect(sent).toEqual([]);

  type($(el, '#name'), 'Ada');
  type($(el, '#age'), '36');
  expect(message()).toBe('');
  $(el, 'button').click();
  expect($(el, 'button').disabled).toBe(true);
  el.querySelector('form')!.dispatchEvent(new Event('submit'));
  expect(sent).toEqual([{ name: 'Ada', age: 36, agree: false }]);
  finish();
  await new Promise((r) => setTimeout(r));
  expect($(el, 'button').disabled).toBe(false);

  form.reset();
  expect($(el, '#name').value).toBe('');
  expect(message()).toBe('');
});

test('model on other elements is left alone', () => {
  const data = { id: 1 };
  const el = show(component(() => html`<my-chart model=${data}></my-chart><p model="x"></p>`));
  expect((el.querySelector('my-chart') as unknown as { getAttribute(n: string): string }).getAttribute('model')).toBe('[object Object]');
  expect(el.querySelector('p')!.getAttribute('model')).toBe('x');
});

test('validators run in order; a bare false is invalid without a message', () => {
  const form = createForm({
    password: {
      value: '',
      validators: [(c) => c.value.length > 0, (c) => c.value.length >= 8 || 'Too short'],
    },
    confirm: { value: '', validators: [(c) => c.value === c.values.password || 'No match'] },
  });
  expect(form.errors()).toEqual({ password: '' });
  expect(form.valid()).toBe(false);
  expect(form.invalid('password')).toBe(false); // not submitted yet
  void form.submit(() => {})();
  expect(form.invalid('password')).toBe(true);
  expect(form.error('password')).toBe('');
  form.fields.password.set('abc');
  expect(form.error('password')).toBe('Too short');
  expect(form.error('confirm')).toBe('No match');
  form.fields.password.set('abcdefgh');
  form.fields.confirm.set('abcdefgh');
  expect(form.valid()).toBe(true);
});

const order = () =>
  createForm({
    customer: '',
    lines: fieldArray(
      {
        item: { value: '', validators: [(c) => !!c.value || 'Item is required'] },
        qty: 1,
      },
      { value: [{ item: 'tea' }], validators: [(c) => c.value.length > 0 || 'Add a line'] },
    ),
  });

test('fieldArray adds, removes, validates and resets rows', async () => {
  const sent: unknown[] = [];
  const form = order();
  const { lines } = form.fields;
  const submit = form.submit((v) => sent.push(v));
  expect(form.values()).toEqual({ customer: '', lines: [{ item: 'tea', qty: 1 }] });

  lines.push();
  const added = lines.rows()[1];
  expect(form.valid()).toBe(false);
  expect(added.error('item')).toBe(''); // not submitted yet
  await submit();
  expect(added.error('item')).toBe('Item is required');
  expect(sent).toEqual([]);

  added.fields.item.set('coffee');
  added.fields.qty.set(2);
  await submit();
  expect(sent).toEqual([{ customer: '', lines: [{ item: 'tea', qty: 1 }, { item: 'coffee', qty: 2 }] }]);

  lines.rows().forEach((row) => lines.remove(row));
  expect(form.error('lines')).toBe('Add a line');
  expect(form.valid()).toBe(false);

  form.reset();
  expect(form.values().lines).toEqual([{ item: 'tea', qty: 1 }]);
  expect(form.error('lines')).toBe('');
});

test('field array rows bind to controls, and nest', () => {
  const form = order();
  const { lines } = form.fields;
  const el = show(component(() => html`${For(
    lines.rows,
    (row) => row,
    (row) => html`<input formControl=${row.fields.item} />`,
  )}`));
  lines.push({ item: 'milk' });
  const inputs = el.querySelectorAll('input');
  expect([...inputs].map((i) => i.value)).toEqual(['tea', 'milk']);
  type(inputs[1], 'oats');
  expect(form.values().lines[1].item).toBe('oats');

  const nested = createForm({
    teams: fieldArray({ members: fieldArray({ name: { value: '', validators: [(c) => !!c.value] } }) }),
  });
  nested.fields.teams.push({ members: [{ name: '' }] });
  expect(nested.valid()).toBe(false);
  nested.fields.teams.rows()[0].fields.members.rows()[0].fields.name.set('Ada');
  expect(nested.valid()).toBe(true);
});

test('reset takes values for fields and rows, and ignores a click event', () => {
  const form = createForm({
    type: 'expense',
    lines: fieldArray({ id: '', included: true }, { value: [{ id: 'a' }] }),
  });
  const rows = () => form.values().lines;
  form.reset({ lines: [{ id: 'a', included: false }, { id: 'b' }] });
  expect(rows()).toEqual([{ id: 'a', included: false }, { id: 'b', included: true }]);
  expect(form.values().type).toBe('expense');
  (form.reset as (e: Event) => void)(new Event('click'));
  expect(form.values()).toEqual({ type: 'expense', lines: [{ id: 'a', included: true }] });
});

test('the row definition decides the row type', () => {
  const form = createForm({ lines: fieldArray({ id: '', included: true }, { value: [{ id: 'a' }] }) });
  const included: boolean = form.values().lines[0].included;
  expect(included).toBe(true);
});

test('undefined in reset or push means the initial value', () => {
  const form = createForm({
    name: { value: 'a', validators: [(c) => c.value.trim() !== ''] },
    lines: fieldArray({ item: 'tea' }),
  });
  form.reset({ name: undefined, lines: [{ item: undefined }] });
  form.fields.lines.push({ item: undefined });
  expect(form.values()).toEqual({ name: 'a', lines: [{ item: 'tea' }, { item: 'tea' }] });
  expect(form.valid()).toBe(true);
});
