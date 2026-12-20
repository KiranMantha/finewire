# API Reference

Everything is imported from `finewire`.

## Reactivity

| Export | Description |
|---|---|
| `signal(value, { equal? })` | writable signal: `()`, `peek`, `set`, `update`, `asReadonly` |
| `computed(fn, { equal? })` | cached derived value: `()`, `peek` |
| `effect(fn)` | runs now and on change; `fn` gets `onCleanup`; returns `{ destroy }` |
| `batch(fn)` | delay effects until `fn` returns |
| `untracked(fn)` | read without subscribing |
| `flushSync()` | run pending effects now |
| `createRoot(fn)` | new scope; returns `{ value, dispose }` |
| `onCleanup(fn)` | run when the current scope is disposed |
| `getOwner()`, `runWithOwner(owner, fn)` | re-enter a scope later, e.g. after `await` |
| `isSignal(v)`, `unwrap(v)` | test for a signal; read it if it is one |
| `isReactive(v)`, `resolve(v)`, `bind(inputs, compute, apply)` | for writing renderers; any function counts as reactive |

## Templates and components

| Export | Description |
|---|---|
| ``html`...` `` | create a template |
| `render(result, container)` | render a template into an element |
| `instantiate(result)` | turn a template into DOM nodes |
| `setDev(on)` | template validation (default on) |
| `component(setup)` | `setup(props, { onMount, onUnmount })` |
| `mount(instance, container)` | returns `{ dispose }` |
| `For(list, keyOf, render)` | keyed list; `render(item, index, current)`, where `current()` is the latest item for the key |
| `Show(cond, render)` | conditional block |
| `createForm(fields)` | form state, see [Forms](Forms) |
| `fieldArray(row, { value?, validators? })` | repeating group inside `createForm` |
| `form.reset(values?)` | back to the initial values, or the ones given |

## Routing

| Export | Description |
|---|---|
| `createRouter(routes, { history?, notFound?, interceptLinks? })` | `mount(el)`, `navigate`, `path`, `params`, `query`, `routeName` |
| `buildRoutes(modules)` | route table from a glob module map |
| `getNotFound(modules)` | the `404.ts` page |
| `filePathToPattern(file)` | `users/[id].ts` → `/users/:id` |
| `createBrowserHistory()`, `createMemoryHistory(initial?)` | history adapters |
| `buildMatcher(routes)`, `matchRoute(compiled, path)` | low-level matching |

## Types

`WritableSignal`, `ReadonlySignal`, `TemplateResult`, `Ctx`, `Setup`, `Component`, `ComponentType`, `AppHandle`, `Router`, `RouterOptions`, `Form`, `FieldGroup`, `FieldArray`, `ArrayConfig`, `Values`, `FieldConfig`, `Validator`, `Control`, `RouteDef`, `RouteContext`, `Page`, `PageModule`, `History`, `GuardLocation`, `GuardResult`.
