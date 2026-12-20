# Getting Started

## Quick start

One command creates a project with routing, a component, a service, a form and a protected page:

```bash
npm create finewirejs my-app
cd my-app
npm install
npm run dev
```

## Add to an existing project

```bash
npm create vite@latest my-app -- --template vanilla-ts
cd my-app
npm install finewirejs
```

Vite isn't required for signals, templates or components. The file-based routing setup uses Vite's `import.meta.glob`.

## A first app

`index.html`:

```html
<div id="root"></div>
<script type="module" src="/src/main.ts"></script>
```

`src/main.ts`:

```ts
import { component, computed, html, mount, signal } from 'finewirejs';

const Counter = component(() => {
  const count = signal(0);
  const doubled = computed(() => count() * 2);

  return html`
    <button onclick=${() => count.update((n) => n + 1)}>+1</button>
    <p>Count: ${count}, doubled: ${doubled}</p>
  `;
});

mount(Counter(), document.getElementById('root')!);
```

```bash
npm run dev
```

`Counter` runs once. Each click updates two text nodes and nothing else.

## Production

Templates are checked for malformed markup the first time each one is used. Turn that off in production:

```ts
import { setDev } from 'finewirejs';

setDev(import.meta.env.DEV);
```

Call it before the first render.

Next: [Signals](Signals).
