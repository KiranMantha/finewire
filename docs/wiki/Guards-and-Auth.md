# Guards and Auth

**Guards are UX, not security.** Anything shipped to the browser can be read. Enforce access on your server.

## The (auth) folder

```
routes/
  login.ts            public
  (auth)/
    guard.ts          protects everything in this folder
    loading.ts        optional, shown while an async guard runs
    dashboard.ts      /dashboard
    admin.ts          /admin
```

A protected route without a `guard.ts` is a startup error.

## Sync guard

Export it as `default`. It reruns when the signals it reads change, so logging out redirects immediately.

`src/auth.ts`:

```ts
import { signal } from 'finewirejs';

export const user = signal<{ roles: string[] } | null>(null);
```

`src/routes/(auth)/guard.ts` (imports your own `../../auth`):

```ts ignore
import type { GuardLocation, GuardResult } from 'finewirejs';
import { user } from '../../auth';

export default (to: GuardLocation): GuardResult => {
  const current = user();
  if (!current) return { redirect: `/login?next=${encodeURIComponent(to.path)}` };
  if (to.meta.roles && !to.meta.roles.some((r) => current.roles.includes(r))) {
    return { redirect: '/403' };
  }
  return true;
};
```

Require a role from a page with `export const meta = { roles: ['admin'] };`.

Check `next` before using it, so a crafted link can't send users to another site:

```ts
const next = new URLSearchParams(location.search).get('next') ?? '/';
const safe = next.startsWith('/') && !next.startsWith('//') ? next : '/';
```

## Async guard

Export `guardAsync` instead. A file must export one kind, not both.

```ts
import type { GuardLocation, GuardResult } from 'finewirejs';

export const guardAsync = async (_to: GuardLocation): Promise<GuardResult> => {
  const res = await fetch('/api/session');
  return res.ok ? true : { redirect: '/login' };
};
```

- It runs on every navigation to a protected route, including param changes.
- The page is hidden while it runs. It stays mounted when only params change, so its own effects already see the new params.
- If it rejects, nothing is shown and the error is logged.
- Signals read after the first `await` don't re-run it.

`src/routes/(auth)/loading.ts`:

```ts
import { html } from 'finewirejs';

export default () => html`<p>Checking your session…</p>`;
```

Redirects replace the history entry. Return `{ redirect, replace: false }` to push instead.
