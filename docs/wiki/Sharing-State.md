# Sharing State

How do two components that aren't parent and child share data? Put the signals in a module and import it. There is no `Context` and no dependency injection, because signals aren't tied to components.

| Need | Angular | React | Finewire |
|---|---|---|---|
| One app-wide instance | `providedIn: 'root'` | context at the root | export from a module |
| Instance per subtree | component `providers` | nested `Provider` | factory, passed as props |
| Fake in tests | DI override | another `Provider` | mock the module, or pass it as a prop |

## A service is a module

`src/cart.service.ts`:

```ts
import { computed, signal } from 'finewirejs';

type Item = { name: string; price: number };

const items = signal<Item[]>([]);

export const cart = {
  items: items.asReadonly(),
  total: computed(() => items().reduce((sum, item) => sum + item.price, 0)),
  add: (item: Item) => items.update((list) => [...list, item]),
  clear: () => items.set([]),
};
```

Any component can use it:

```ts ignore
import { component, html } from 'finewirejs';
import { cart } from './cart.service';

export const AddButton = component(
  () => html`<button onclick=${() => cart.add({ name: 'Book', price: 10 })}>Add</button>`,
);

export const CartBadge = component(() => html`<span>Total: ${cart.total}</span>`);
```

Clicking the button updates the badge's text and nothing else, wherever the two are on the page.

Keep the writable signal private and export a read-only view plus functions. Then every change goes through the service.

## Separate instances

Export a factory when each part of the page needs its own copy.

```ts
import { component, html, signal, type ReadonlySignal } from 'finewirejs';

const createCounter = () => {
  const count = signal(0);
  return { count: count.asReadonly(), add: () => count.update((n) => n + 1) };
};
type Counter = ReturnType<typeof createCounter>;

const Display = component<{ count: ReadonlySignal<number> }>(({ count }) => html`<b>${count}</b>`);
const Controls = component<{ counter: Counter }>(
  ({ counter }) => html`<button onclick=${counter.add}>+1</button>`,
);

const Widget = component(() => {
  const counter = createCounter(); // one per Widget
  return html`<div>${Display({ count: counter.count })} ${Controls({ counter })}</div>`;
});

export const Page = component(() => html`${Widget()} ${Widget()}`);
```

A deeply nested child needs the instance passed through each level.

## Effects and lifetime

A module lives as long as the app, so an `effect` at module level runs until the page closes. That suits things like persistence:

```ts
import { effect, signal } from 'finewirejs';

export const theme = signal(localStorage.getItem('theme') ?? 'light');

effect(() => localStorage.setItem('theme', theme()));
```

An effect or computed created by a factory *inside a component* is disposed with that component.

## Loading data

```ts
import { signal } from 'finewirejs';

type User = { name: string };

const user = signal<User | null>(null);
const error = signal<string | null>(null);

export const session = {
  user: user.asReadonly(),
  error: error.asReadonly(),
  async load() {
    error.set(null);
    try {
      const res = await fetch('/api/me');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      user.set(await res.json());
    } catch (e) {
      error.set(String(e));
    }
  },
};
```

[Guards](Guards-and-Auth) can read the same signals.

## Testing

Module state carries over between tests in one file, so give a service a way to reset (`cart.clear()` above) and call it in `beforeEach`.
