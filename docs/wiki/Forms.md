# Forms

## Two-way binding: `:model`

`:model=${signal}` keeps a control and a signal in sync.

```ts
import { component, html, signal } from 'finewirejs';

const Profile = component(() => {
  const name = signal('');
  const age = signal(30);
  const news = signal(false);
  const plan = signal('free');
  const tags = signal<string[]>([]);

  return html`
    <input :model=${name} />
    <input type="number" :model=${age} />
    <input type="checkbox" :model=${news} />
    <input type="radio" name="plan" value="free" :model=${plan} />
    <input type="radio" name="plan" value="pro" :model=${plan} />
    <select multiple :model=${tags}>
      <option value="a">A</option>
      <option value="b">B</option>
    </select>
    <p>${name}, ${age}, ${plan}</p>
  `;
});
```

| Control | Signal holds |
|---|---|
| text, email, password, date, textarea, etc. | string |
| number, range, radio, select | number if the signal started as a number, otherwise string. An empty number field is `NaN` |
| checkbox | boolean |
| `select multiple` | string array |

File inputs aren't supported; use `onchange`. For a group of checkboxes, give each one its own boolean signal.

## Validation and submit: `createForm`

```ts
import { component, createForm, html } from 'finewirejs';

const Signup = component(() => {
  const form = createForm(
    { email: '', password: '', confirm: '' },
    {
      email: (v) => !v.includes('@') && 'Enter a valid email',
      password: (v) => v.length < 8 && 'At least 8 characters',
      confirm: (v, all) => v !== all.password && 'Passwords do not match',
    },
  );

  const save = async (values: { email: string; password: string }) => {
    await fetch('/api/signup', { method: 'POST', body: JSON.stringify(values) });
  };

  return html`
    <form onsubmit=${form.submit(save)} novalidate>
      <input type="email" :model=${form.fields.email} />
      <small>${() => form.error('email')}</small>

      <input type="password" :model=${form.fields.password} />
      <small>${() => form.error('password')}</small>

      <input type="password" :model=${form.fields.confirm} />
      <small>${() => form.error('confirm')}</small>

      <button disabled=${form.submitting}>Sign up</button>
      <button type="button" onclick=${form.reset}>Reset</button>
    </form>
  `;
});
```

| | |
|---|---|
| `fields.x` | writable signal for one field |
| `values()` | all fields as an object |
| `errors()`, `valid()` | current validation results |
| `error(name)` | message to show; empty until the first submit attempt |
| `submit(fn)` | submit listener: prevents reload, calls `fn` only when valid, ignores repeats while it runs |
| `submitting()` | true while `fn` is running |
| `reset()` | restore initial values and hide errors |

Use `form.reset`, not `<button type="reset">`, which changes the controls without updating the signals.

If `fn` throws, the error is not caught for you. Handle it inside `fn` and show it with a signal.

Validators are synchronous. Check things like "is this username taken" inside `fn`.
