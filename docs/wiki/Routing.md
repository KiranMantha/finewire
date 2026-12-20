# Routing

## Files become URLs

| File in `src/routes/` | URL |
|---|---|
| `index.ts` | `/` |
| `users/index.ts` | `/users` |
| `users/[id].ts` | `/users/:id` |
| `[org]/settings.ts` | `/:org/settings` |
| `docs/[...slug].ts` | `/docs` and `/docs/*` |
| `404.ts` | shown when nothing matches |
| `(marketing)/about.ts` | `/about` (a `(group)` folder adds no URL segment) |

## Setup

`src/main.ts`:

```ts
import { buildRoutes, createRouter, getNotFound, type PageModule } from 'finewirejs';

const modules = import.meta.glob('./routes/**/*.ts', { eager: true }) as Record<string, PageModule>;

const router = createRouter(buildRoutes(modules), { notFound: getNotFound(modules) });
router.mount(document.getElementById('root')!);
```

## Pages

The default export is a setup function that receives the route context.

`src/routes/users/[id].ts`:

```ts
import { html, type RouteContext } from 'finewirejs';

export default (ctx: RouteContext) => html`
  <h1>User ${() => ctx.params().id}</h1>
  <p>Tab: ${() => ctx.query().tab ?? 'profile'}</p>
  <a href="/users/2?tab=posts">next user</a>
  <button onclick=${() => ctx.navigate('/')}>home</button>
`;

export const meta = { title: 'User' };
```

| `ctx` | |
|---|---|
| `params()`, `query()`, `path()` | live values |
| `name`, `meta` | the matched route's name and `meta` export |
| `navigate(to)` | go to a URL |

Going from `/users/1` to `/users/2` keeps the page and updates `params()`. Read params inside a function (`() => ctx.params().id`), not once in setup.

A page can also be a `component<RouteContext>(...)` if you want `onMount`.

## Links

Plain `<a href="/...">` links are routed for you. These are left to the browser: external links, `target` other than `_self`, `download`, `data-external`, and modified clicks. Turn interception off with `createRouter(routes, { interceptLinks: false })`.

## Layout around pages

```ts
import { component, createRouter, html, mount } from 'finewirejs';

const outlet = document.createElement('div');
const Shell = component(() => html`<nav><a href="/">Home</a></nav>${outlet}`);

mount(Shell(), document.getElementById('root')!);
createRouter([]).mount(outlet);
```

## Without files

```ts
import { createMemoryHistory, createRouter, html, type RouteContext } from 'finewirejs';

const router = createRouter(
  [{ pattern: '/hello/:who', name: 'hello', page: (ctx: RouteContext) => html`<p>${() => ctx.params().who}</p>` }],
  { history: createMemoryHistory('/hello/world') }, // for tests
);
```

## Deploying

Configure your server to serve `index.html` for unknown paths. Apps under a sub-path (`example.com/app/`) are not supported yet.
