# <img src="docs/assets/logo.svg" alt="" width="40" align="top"> Finewire

**A tiny signals-based UI framework with fine-grained reactivity — no virtual DOM, no re-renders.**

[![license](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
![size](https://img.shields.io/badge/core-~4.7KB%20gzip-brightgreen.svg)
![types](https://img.shields.io/badge/TypeScript-strict-blue.svg)

**[Try it on StackBlitz](https://stackblitz.com/github/KiranMantha/finewire/tree/main/create-finewire/template?file=src/routes/index.ts)** · [Documentation](https://kiranmantha.github.io/finewire/) · [Getting Started](https://kiranmantha.github.io/finewire/wiki/Getting-Started.html) · [API Reference](https://kiranmantha.github.io/finewire/wiki/API-Reference.html)

---

Finewire is a small framework for building single-page apps. A component's setup runs **once**; a state change patches only the specific DOM nodes that depend on it. There's no virtual DOM, no diffing, and no component re-execution — which means no `useMemo`, no `useCallback`, no dependency arrays, and nothing to memoize.

```ts
import { signal, html, component, mount } from 'finewire';

const Counter = component(() => {
  const count = signal(0);
  return html`
    <button onclick=${() => count.set(count() + 1)}>+1</button>
    <p>Count: ${() => count()}</p>
  `;
});

mount(Counter(), document.getElementById('root')!);
```

Clicking `+1` updates the `<p>` — it does **not** re-run `Counter`. The body executes a single time to wire signals to nodes; after that, writes flow straight to the DOM.

## Why Finewire

- **No re-renders.** The component function runs once. State changes patch nodes directly, so the whole class of "why is this re-rendering?" problems — and the hooks that exist to tame them — simply don't apply.
- **Fine-grained by default.** Only the exact hole that reads a changed signal updates. The rest of the DOM is untouched.
- **One rule, not a hook zoo.** A template hole is *live* if you give it a function, *frozen* if you give it a value. That single idea replaces the dependency-array apparatus.
- **Tiny.** ~4.7KB gzipped core, ~6.5KB with the router.
- **Standard HTML.** Tagged template literals — no JSX, no compile step, no directives polluting your markup.
- **File-based routing** built in, with dynamic params, catch-alls, and folder-based auth guards.
- **Strict TypeScript** throughout.

## Core concepts

### Signals — reactive state

```ts
const count = signal(0);
count();                     // read
count.set(5);                // write
count.update(n => n + 1);    // write from current

const doubled = computed(() => count() * 2);   // derived, memoized

effect(() => console.log(count()));            // side effect, auto-tracked
```

`signal` for state you own, `computed` for state you derive, `effect` for things that happen. No dependency arrays — effects and computeds subscribe to exactly what they read.

### Templates — the one rule

A hole is reactive if it's a **function**, static if it's a **value**:

```ts
html`<p>${count()}</p>`         // ❌ frozen — the value, set once
html`<p>${() => count()}</p>`   // ✅ live — updates when count changes
```

This is the single most important thing to learn. If something isn't updating, it's almost always a missing `() =>`.

### Components

```ts
const Greeting = component<{ name: string }>(({ name }, { onMount, onUnmount }) => {
  onMount(() => console.log('mounted'));
  return html`<h1>Hello, ${name}!</h1>`;
});
```

Setup runs once. Props that change over time are passed as accessors (functions); static props are plain values. Lifecycle is `onMount` / `onUnmount`.

### Routing

Files in `src/routes/` become URLs (the file discovery below uses Vite's `import.meta.glob`):

```
routes/
  index.ts            → /
  about.ts            → /about
  users/[id].ts       → /users/:id
  docs/[...slug].ts   → /docs/*   (catch-all)
  404.ts              → not-found page
```

```ts
// routes/users/[id].ts
import { html, type RouteContext } from 'finewire';

export default (ctx: RouteContext) => html`<h1>User ${() => ctx.params().id}</h1>`;
```

```ts
// main.ts
const modules = import.meta.glob('./routes/**/*.ts', { eager: true });
createRouter(buildRoutes(modules), { notFound: getNotFound(modules) })
  .mount(document.getElementById('root')!);
```

Route params are signals — navigating `/users/1` → `/users/2` updates the param without remounting the page.

### Protected routes

Drop a file in the reserved `(auth)/` folder and it's protected — no list to maintain:

```
routes/
  login.ts              → public
  (auth)/
    guard.ts            → the guard for everything below
    dashboard.ts        → protected
    admin.ts            → protected (+ roles via meta)
```

```ts
// routes/(auth)/guard.ts (isLoggedIn and hasRole are yours)
import type { GuardLocation } from 'finewire';

export default (to: GuardLocation) => {
  if (!isLoggedIn()) return { redirect: `/login?next=${to.path}` };
  if (to.meta.roles && !to.meta.roles.some(hasRole)) return { redirect: '/403' };
  return true;
};
```

Guards run on every entry and are never cached. Sync guards also re-fire when the auth signals they read change (log out and you're redirected off a protected page with no navigation). Async guards, exported as `guardAsync`, don't track signals read after their first `await`. **Route guards are UX, not security** — enforce real access control on your server.

## Getting started

Create a new app:

```bash
npm create finewire my-app
```

Or add Finewire to an existing project:

```bash
npm install finewire
```

Finewire ships as ES modules with TypeScript declarations.

## Documentation

Building with an AI assistant? Give it [llms.txt](https://kiranmantha.github.io/finewire/llms.txt). It is also in the package at `node_modules/finewire/docs/llms.txt`.

Full documentation is in the [Wiki](https://github.com/KiranMantha/finewire/wiki):

| | |
|---|---|
| [Getting Started](https://github.com/KiranMantha/finewire/wiki/Getting-Started) | install, project layout, first app |
| [Signals](https://github.com/KiranMantha/finewire/wiki/Signals) | `signal`, `computed`, `effect`, batching, cleanup |
| [Templates and Reactivity](https://github.com/KiranMantha/finewire/wiki/Templates-and-Reactivity) | holes, attributes, events |
| [Components](https://github.com/KiranMantha/finewire/wiki/Components) | props, lifecycle, lists, conditionals |
| [Sharing State](https://github.com/KiranMantha/finewire/wiki/Sharing-State) | services and data between unrelated components |
| [Forms](https://github.com/KiranMantha/finewire/wiki/Forms) | two-way binding, validation, submit |
| [Routing](https://github.com/KiranMantha/finewire/wiki/Routing) | file conventions, params, navigation |
| [Guards and Auth](https://github.com/KiranMantha/finewire/wiki/Guards-and-Auth) | protected routes, sync and async guards, roles |
| [Mental Model vs React](https://github.com/KiranMantha/finewire/wiki/Mental-Model-vs-React) | what replaces hooks |
| [API Reference](https://github.com/KiranMantha/finewire/wiki/API-Reference) | every export |
| [Gotchas and FAQ](https://github.com/KiranMantha/finewire/wiki/Gotchas-and-FAQ) | common mistakes and known limits |

## How it compares

If you know React: Finewire keeps the component-and-props model but removes the re-render. That deletes an entire category of concerns.

| React | Finewire |
|---|---|
| `useState` | `signal` |
| `useMemo` | `computed` |
| `useEffect(fn, [deps])` | `effect(fn)` — auto-tracked, no deps array |
| `useEffect(fn, [])` | `onMount(fn)` |
| `useCallback` / `React.memo` | *(not needed — nothing re-runs)* |
| `useContext` + provider | a module-level `signal` |

The trade: you learn one rule (live holes are functions, frozen holes are values) instead of a set of optimization hooks. The default path is already the fast one.

## Project scripts

```bash
npm run dev         # start the demo app with Vite
npm test            # run the tests
npm run build       # build the library into dist/
npm run build:demo  # type-check and build the demo into dist-demo/
```

## Status

Finewire is at version 1.x. The reactive core, templates, components and router have tests. There is no server-side rendering or hydration.

## Contributing

Bug reports and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](./LICENSE) © [Kiran Mantha](https://github.com/KiranMantha)