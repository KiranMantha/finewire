# Signals

## signal

A value you can read, write and subscribe to.

```ts
import { signal } from 'finewirejs';

const count = signal(0);
count();                    // read (subscribes the running effect or computed)
count.peek();               // read without subscribing
count.set(5);               // write
count.update((n) => n + 1); // write from the current value
const view = count.asReadonly();
```

A write is ignored when the new value is identical (`Object.is`). So **replace** objects and arrays, don't mutate them:

```ts
import { signal } from 'finewirejs';

const todos = signal<string[]>([]);
todos.update((list) => [...list, 'milk']); // updates
todos.peek().push('eggs');                 // nothing updates
```

Pass `equal` to change the comparison:

```ts
import { signal } from 'finewirejs';

const point = signal({ x: 0 }, { equal: (a, b) => a.x === b.x });
```

## computed

A derived value. It is lazy, cached, and only notifies when its result changes.

```ts
import { computed, signal } from 'finewirejs';

const price = signal(10);
const qty = signal(2);
const total = computed(() => price() * qty());

total(); // 20
```

## effect

Runs immediately, then again whenever something it read changes. Use it for work outside the template: storage, timers, logging, third-party widgets.

```ts
import { effect, signal } from 'finewirejs';

const delay = signal(1000);

const ref = effect((onCleanup) => {
  const id = setInterval(() => console.log('tick'), delay());
  onCleanup(() => clearInterval(id)); // before the next run, and on destroy
});

delay.set(500); // old timer cleared, new one started
ref.destroy();
```

Effects and computeds created inside an effect belong to that run and are disposed before the next one.

## batch and untracked

```ts
import { batch, effect, signal, untracked } from 'finewirejs';

const first = signal('Ada');
const last = signal('Lovelace');
const theme = signal('dark');

effect(() => {
  const name = `${first()} ${last()}`;
  console.log(name, untracked(() => theme())); // theme changes don't re-run this
});

batch(() => {
  first.set('Grace');
  last.set('Hopper');
}); // logs once
```

## Scopes

Effects made in a component are disposed with it. Outside a component, use `createRoot`:

```ts
import { createRoot, effect, onCleanup, signal } from 'finewirejs';

const n = signal(0);

const { dispose } = createRoot(() => {
  effect(() => console.log(n()));
  onCleanup(() => console.log('disposed'));
});

dispose();
```
