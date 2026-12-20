# Templates and Reactivity

## Live or fixed

```ts
import { component, html, signal } from 'finewirejs';

const Demo = component(() => {
  const count = signal(0);
  return html`
    <p>${count}</p>               <!-- live: a signal is a function -->
    <p>${() => count() * 2}</p>   <!-- live: derived -->
    <p>${count()}</p>             <!-- fixed: shows 0 forever -->
  `;
});
```

If something doesn't update, look for a missing `() =>`.

## Attributes and properties

```ts
import { component, html, signal } from 'finewirejs';

const Field = component(() => {
  const text = signal('');
  const busy = signal(false);
  const size = signal('large');

  return html`
    <div class="field ${size}">
      <input value=${text} disabled=${busy} />
      <input type="checkbox" checked=${busy} />
      <button ?data-busy=${busy} aria-label=${() => `Send ${text()}`}>Send</button>
      <span .textContent=${text}></span>
    </div>
  `;
});
```

| Syntax | Effect |
|---|---|
| `name=${x}` | sets the property if the element has one, otherwise the attribute. `false` or `null` removes the attribute |
| `?name=${x}` | adds or removes an empty attribute |
| `.name=${x}` | always sets the property; case is preserved |
| `model=${signal}`, `formControl=${field}` | two-way binding on form controls, see [Forms](Forms) |

## Events

Use the standard `on*` attributes.

```ts
import { component, html } from 'finewirejs';

const Buttons = component(() => html`
  <button onclick=${(e: MouseEvent) => console.log(e.clientX)}>click me</button>
  <input onkeydown=${(e: KeyboardEvent) => console.log(e.key)} />
`);
```

A function in an `on*` position is a listener. It is never treated as a live value.

The HTML parser lowercases attribute names, so `onitemSelected` listens for `itemselected`. Give your own events lowercase names.

## What a hole can produce

Text, numbers, DOM nodes, `html` templates, component instances, and arrays of these. `null`, `undefined`, `true` and `false` render nothing. Strings are inserted as text, so markup in them is not interpreted.

```ts
import { component, html, signal } from 'finewirejs';

const Status = component(() => {
  const error = signal<string | null>(null);
  return html`<div>${() => (error() ? html`<p class="error">${error}</p>` : null)}</div>`;
});
```

## Rendering without a component

```ts
import { html, render } from 'finewirejs';

render(html`<h1>Hello</h1>`, document.body);
```

Effects created this way live until you dispose them; prefer `component` and `mount` for anything that goes away.

## Markup rules

Close every non-void element (or self-close it). Don't put `${}` in tag or attribute names. See [Gotchas](Gotchas-and-FAQ) for a note on `<select>` values.
