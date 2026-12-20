# Components

`component(setup)` returns a function. Calling it runs `setup` once and returns `{ nodes, dispose }`.

## Props

Plain values are fixed. Pass a signal or function for anything that changes.

```ts
import { component, html, mount, signal, type ReadonlySignal } from 'finewire';

const Greeting = component<{ name: string; visits: ReadonlySignal<number> }>(
  ({ name, visits }) => html`<p>Hello ${name}, visit ${visits}</p>`,
);

const App = component(() => {
  const visits = signal(1);
  return html`<main>
    ${Greeting({ name: 'Ada', visits })}
    <button onclick=${() => visits.update((v) => v + 1)}>visit</button>
  </main>`;
});

mount(App(), document.body);
```

## Lifecycle

```ts
import { component, html, signal } from 'finewire';

const Clock = component((_, { onMount, onUnmount }) => {
  const now = signal(new Date().toLocaleTimeString());

  onMount(() => {
    const id = setInterval(() => now.set(new Date().toLocaleTimeString()), 1000);
    return () => clearInterval(id); // runs on dispose
  });
  onUnmount(() => console.log('bye'));

  return html`<time>${now}</time>`;
});
```

## Conditionals: Show

```ts
import { component, html, Show, signal } from 'finewire';

const Panel = component(() => {
  const open = signal(false);
  return html`<section>
    <button onclick=${() => open.set(!open.peek())}>toggle</button>
    ${Show(open, () => html`<p>Details</p>`)}
  </section>`;
});
```

The content is built when the condition becomes true and disposed when it becomes false. Call `Show` and `For` directly in a template, as above.

## Lists: For

`For(list, keyOf, render)` renders each key **once**. There are two ways to change a row after that.

### Updating a row in place

The third argument of `render` is a read-only signal with the latest item for that key. Use it when the list is replaced with new objects, for example after a fetch or an edit:

```ts
import { component, For, html, signal } from 'finewire';

const Groups = component(() => {
  const groups = signal([{ id: 1, name: 'Trip' }]);
  const rename = () => groups.update((list) => list.map((g) => ({ ...g, name: g.name + '!' })));

  return html`
    <button onclick=${rename}>rename</button>
    <ul>${For(groups, (g) => g.id, (_first, _index, group) => html`<li>${() => group().name}</li>`)}</ul>
  `;
});
```

The `<li>` stays the same element and only its text changes. Three rules:

- Read it inside a function: `${() => group().name}`. `${group().name}` is read once.
- The first argument (and `index`) keep the values the row was created with. In event handlers, use `group.peek()` for the latest item.
- It follows new objects. Mutating the old object changes nothing.

Keep the key as the item's identity (`g.id`). Don't put its content into the key: that rebuilds the whole row and loses focus and row state.

### State that belongs to the row

When a row owns a value that changes by itself, such as a checkbox, keep it in a signal on the item:

```ts
import { component, For, html, signal, type WritableSignal } from 'finewire';

type Todo = { id: number; title: string; done: WritableSignal<boolean> };

const Row = component<{ todo: Todo; remove: () => void }>(
  ({ todo, remove }) => html`<li class=${() => (todo.done() ? 'done' : '')}>
    <input type="checkbox" checked=${todo.done} onchange=${() => todo.done.set(!todo.done.peek())} />
    ${todo.title}
    <button onclick=${remove}>x</button>
  </li>`,
);

const Todos = component(() => {
  let nextId = 1;
  const todos = signal<Todo[]>([]);
  const add = (title: string) =>
    todos.update((list) => [...list, { id: nextId++, title, done: signal(false) }]);
  const remove = (id: number) => todos.update((list) => list.filter((t) => t.id !== id));

  return html`
    <input onkeydown=${(e: KeyboardEvent) => {
      const input = e.target as HTMLInputElement;
      if (e.key !== 'Enter' || !input.value) return;
      add(input.value);
      input.value = '';
    }} />
    <ul>${For(todos, (t) => t.id, (todo) => Row({ todo, remove: () => remove(todo.id) }))}</ul>
  `;
});
```

Rows work in tables too:

```ts
import { component, For, html, signal } from 'finewire';

const Scores = component(() => {
  const players = signal([{ name: 'Ada', score: 3 }]);
  return html`<table>
    <tbody>
      ${For(players, (p) => p.name, (p) => html`<tr><td>${p.name}</td><td>${p.score}</td></tr>`)}
    </tbody>
  </table>`;
});
```

## Shared state

Put a signal in a module and import it. There are no providers. See [Sharing State](Sharing-State).

```ts
import { signal } from 'finewire';

export const theme = signal<'light' | 'dark'>('light');
```

## Cleaning up

`mount` returns a handle: `const app = mount(App(), el); app.dispose();`
