# Forms

- [Two-way binding](#two-way-binding-model-and-formcontrol)
- [Controls](#controls)
- [createForm](#createform)
- [Validation](#validation)
- [Submitting](#submitting)
- [Recipes](#recipes)
- [Accessibility](#accessibility)
- [Testing](#testing)
- [Limits](#limits)

## Two-way binding: `model` and `formControl`

`model=${signal}` keeps a control and a signal in sync in both directions. `formControl=${field}` does the same for a [createForm](#createform) field. They work identically; the two names show whether a control belongs to a form.

They bind only on `<input>`, `<select>` and `<textarea>`. On any other element, `model` is an ordinary attribute.

```ts
import { component, html, signal } from 'finewire';

const Hello = component(() => {
  const name = signal('');
  return html`
    <input model=${name} />
    <p>Hello ${name}</p>
    <button onclick=${() => name.set('Ada')}>Fill</button>
  `;
});
```

Pass the signal itself, not its value or a function: `model=${name}`. A computed or `() => name()` can't be written to and throws an error.

`model` works on its own, without `createForm`.

## Controls

### Text-like inputs and textarea

`text`, `email`, `password`, `search`, `tel`, `url`, `color`, `date`, `time`, `datetime-local`, `month`, `week` and `<textarea>` hold a **string**, updated on every keystroke.

```ts
import { component, html, signal } from 'finewire';

const Texts = component(() => {
  const bio = signal('');
  const birthday = signal(''); // "2026-12-20", or "" when empty

  return html`
    <textarea model=${bio} maxlength="200"></textarea>
    <small>${() => 200 - bio().length} left</small>
    <input type="date" model=${birthday} />
  `;
});
```

Start with `''`, not `null` or `undefined`.

### Number and range

If the signal **starts as a number**, it stays a number.

```ts
import { component, html, signal } from 'finewire';

const Numbers = component(() => {
  const qty = signal(1);
  const volume = signal(50);

  return html`
    <input type="number" min="1" model=${qty} />
    <input type="range" min="0" max="100" model=${volume} />
    <p>${() => (Number.isNaN(qty()) ? 'no quantity' : `${qty()} items`)}, volume ${volume}</p>
  `;
});
```

- An empty number field is `NaN`. Use `signal(NaN)` for a field that starts empty.
- `min` and `max` don't stop someone typing an out-of-range number. Validate it.

### Checkbox

Holds a **boolean**.

```ts
import { component, html, signal } from 'finewire';

const Terms = component(() => {
  const agreed = signal(false);
  return html`
    <label><input type="checkbox" model=${agreed} /> I accept the terms</label>
    <button disabled=${() => !agreed()}>Continue</button>
  `;
});
```

### A group of checkboxes

`model` doesn't collect checkboxes into an array. Bind `checked` and update the array yourself:

```ts
import { component, html, signal } from 'finewire';

const Toppings = component(() => {
  const picked = signal<string[]>([]);
  const toggle = (name: string) =>
    picked.update((list) => (list.includes(name) ? list.filter((n) => n !== name) : [...list, name]));

  return html`
    ${['cheese', 'basil', 'olives'].map(
      (name) => html`<label>
        <input type="checkbox" checked=${() => picked().includes(name)} onchange=${() => toggle(name)} />
        ${name}
      </label>`,
    )}
    <p>${() => picked().join(', ')}</p>
  `;
});
```

A `<select multiple>` gives you the array with no extra code.

### Radio buttons

Bind every radio in the group to the **same** signal. It holds the `value` of the checked one.

```ts
import { component, html, signal } from 'finewire';

const Plan = component(() => {
  const plan = signal('free');
  return html`
    <fieldset>
      <legend>Plan</legend>
      <label><input type="radio" name="plan" value="free" model=${plan} /> Free</label>
      <label><input type="radio" name="plan" value="pro" model=${plan} /> Pro</label>
    </fieldset>
  `;
});
```

Give the group a `name` so arrow keys move between the options. If the signal starts as a number, `value="2"` is read back as `2`.

### Select

```ts
import { component, For, html, signal } from 'finewire';

const Country = component(() => {
  const country = signal('in');
  const languages = signal<string[]>(['en']);
  const countries = signal<{ code: string; name: string }[]>([]);

  setTimeout(() => countries.set([{ code: 'us', name: 'United States' }, { code: 'in', name: 'India' }]), 500);

  return html`
    <select model=${country}>
      <option value="" disabled>Choose…</option>
      ${For(countries, (c) => c.code, (c) => html`<option value=${c.code}>${c.name}</option>`)}
    </select>

    <select multiple model=${languages}>
      <option value="en">English</option>
      <option value="hi">Hindi</option>
    </select>
  `;
});
```

- Options that arrive later are matched to the signal's value when they appear.
- A single select holds a string, or a number if the signal started as one. A `multiple` select always holds a **string array**.
- For "nothing chosen", start with `''`.

### File inputs

Browsers don't allow a page to set a file input's value, so `model` and `formControl` throw. Use `onchange`:

```ts
import { component, html, signal } from 'finewire';

const Upload = component(() => {
  const file = signal<File | null>(null);
  return html`
    <input type="file" onchange=${(e: Event) => file.set((e.target as HTMLInputElement).files?.[0] ?? null)} />
    <p>${() => file()?.name ?? 'No file'}</p>
  `;
});
```

## createForm

`createForm(fields)` creates one signal per field, plus validation and submit handling. Write each field as its starting value:

```ts
import { createForm } from 'finewire';

const form = createForm({ email: '' });
```

To validate a field, write it as `{ value, validators }`:

```ts
import { createForm } from 'finewire';

const form = createForm({
  email: {
    value: '',
    validators: [(control) => control.value.includes('@') || 'Enter a valid email'],
  },
  nickname: '', // no rules
});
```

A sign-up form:

```ts
import { component, createForm, html } from 'finewire';

const Signup = component(() => {
  const form = createForm({
    email: { value: '', validators: [(c) => c.value.includes('@') || 'Enter a valid email'] },
    password: { value: '', validators: [(c) => c.value.length >= 8 || 'Use at least 8 characters'] },
    confirm: { value: '', validators: [(c) => c.value === c.values.password || 'Passwords do not match'] },
    agree: { value: false, validators: [(c) => c.value || 'You must accept the terms'] },
  });

  const save = async ({ email, password }: { email: string; password: string }) => {
    await fetch('/api/signup', { method: 'POST', body: JSON.stringify({ email, password }) });
  };

  return html`
    <form onsubmit=${form.submit(save)} novalidate>
      <label>Email <input type="email" formControl=${form.fields.email} /></label>
      <small>${() => form.error('email')}</small>

      <label>Password <input type="password" formControl=${form.fields.password} /></label>
      <small>${() => form.error('password')}</small>

      <label>Confirm <input type="password" formControl=${form.fields.confirm} /></label>
      <small>${() => form.error('confirm')}</small>

      <label><input type="checkbox" formControl=${form.fields.agree} /> I accept the terms</label>
      <small>${() => form.error('agree')}</small>

      <button disabled=${form.submitting}>${() => (form.submitting() ? 'Saving…' : 'Sign up')}</button>
      <button type="button" onclick=${form.reset}>Reset</button>
    </form>
  `;
});
```

`novalidate` turns off the browser's own popups so your messages are the only ones shown.

| Member | |
|---|---|
| `fields.x` | writable signal for one field |
| `values()` | all fields as one object |
| `errors()` | messages of the invalid fields, whether shown or not |
| `error(name)` | the message to display: empty until the first submit attempt |
| `invalid(name)` | true once a submit was attempted and the field is invalid |
| `valid()` | true when there are no errors |
| `submit(fn)` | an `onsubmit` listener |
| `submitting()` | true while `fn` is running |
| `reset(values?)` | restore initial values, or the ones given, and hide errors |

The field names are fixed by what you pass in. For repeating groups, see [fieldArray](#repeating-rows-fieldarray). If you name the field types separately, use `type`, not `interface`:

```ts
import { createForm } from 'finewire';

type Profile = { name: string; age: number; role: 'admin' | 'user' };

const initial: Profile = { name: '', age: NaN, role: 'user' };
const form = createForm(initial);
form.fields.role.set('admin');
```

## Validation

A validator receives a `control`:

| | |
|---|---|
| `control.value` | this field's value |
| `control.values` | every field's value, for cross-field rules |

It returns `true` when valid, `false` when invalid, or a string: invalid, with that message. Return real booleans: use `!!control.value`, not `control.value`.

Validators rerun as values change.

### Several rules on one field

They run in order, and the first failure wins.

```ts
import { createForm, type Validator } from 'finewire';

const required: Validator<string> = (c) => !!c.value.trim() || 'Required';
const minLength = (n: number): Validator<string> => (c) => c.value.length >= n || `At least ${n} characters`;

const form = createForm({
  username: { value: '', validators: [required, minLength(3)] },
});
```

### A rule without a message

Return `false` and use `invalid(name)` to style the field:

```ts
import { component, createForm, html } from 'finewire';

const Code = component(() => {
  const form = createForm({ code: { value: '', validators: [(c) => c.value.length === 6] } });
  return html`
    <form onsubmit=${form.submit(() => {})}>
      <input formControl=${form.fields.code} class=${() => (form.invalid('code') ? 'error' : '')} />
      <button>Verify</button>
    </form>
  `;
});
```

### Numbers

```ts
import { createForm } from 'finewire';

const form = createForm({
  age: {
    value: NaN,
    validators: [
      (c) => !Number.isNaN(c.value) || 'Required',
      (c) => c.value >= 18 || 'You must be 18 or over',
    ],
  },
});
```

### A field that depends on another

```ts
import { createForm } from 'finewire';

const form = createForm({
  contact: 'email',
  phone: {
    value: '',
    validators: [(c) => c.values.contact !== 'phone' || !!c.value || 'Enter a phone number'],
  },
});
```

### When errors appear

`error(name)` shows nothing until the user tries to submit. To show a message as soon as the user leaves a field, track that yourself and read `errors()`:

```ts
import { component, createForm, html, signal } from 'finewire';

const Email = component(() => {
  const form = createForm({
    email: { value: '', validators: [(c) => c.value.includes('@') || 'Enter a valid email'] },
  });
  const touched = signal(false);
  const message = () => form.error('email') || (touched() ? (form.errors().email ?? '') : '');

  return html`
    <form onsubmit=${form.submit(() => {})} novalidate>
      <input formControl=${form.fields.email} onblur=${() => touched.set(true)} />
      <small>${message}</small>
      <button>Save</button>
    </form>
  `;
});
```

To show errors while typing, display `form.errors().email` directly.

## Submitting

`form.submit(fn)` returns a listener that:

1. stops the page from reloading,
2. reveals errors,
3. calls `fn(values)` only if the form is valid,
4. ignores further submits until `fn` finishes.

Attach it to `<form onsubmit>`, so both the button and the Enter key work.

### Server errors

`fn`'s errors aren't caught for you. Catch them and keep them in a signal:

```ts
import { component, createForm, html, signal } from 'finewire';

const Login = component(() => {
  const form = createForm({ email: '', password: '' });
  const failure = signal('');

  const login = async (values: { email: string; password: string }) => {
    failure.set('');
    try {
      const res = await fetch('/api/login', { method: 'POST', body: JSON.stringify(values) });
      if (!res.ok) failure.set(res.status === 401 ? 'Wrong email or password' : 'Something went wrong');
    } catch {
      failure.set('Network error');
    }
  };

  return html`
    <form onsubmit=${form.submit(login)}>
      <input type="email" formControl=${form.fields.email} />
      <input type="password" formControl=${form.fields.password} />
      <p role="alert">${failure}</p>
      <button disabled=${form.submitting}>Log in</button>
    </form>
  `;
});
```

The same pattern covers checks that need the server, such as "is this username taken": validators are synchronous, so do those inside `fn`.

### Clearing after success

Call `form.reset()`. To fill the form with a saved record, pass its values, for example `form.reset({ name: 'Ada' })`. Fields you leave out, or set to `undefined`, go back to their initial values, and a later `form.reset()` still returns to the initial values.

To keep one value, set it again afterwards:

```ts
import { createForm } from 'finewire';

const form = createForm({ title: '', tag: 'general' });

const add = ({ title, tag }: { title: string; tag: string }) => {
  console.log(title, tag);
  form.reset();
  form.fields.tag.set(tag);
};

const onSubmit = form.submit(add);
```

## Recipes

### Editing data from the server

`initial` is read once, and `reset()` returns to it. So create the form **after** the data arrives:

```ts
import { component, createForm, html, Show, signal } from 'finewire';

type User = { name: string; email: string };

const EditForm = component<{ user: User }>(({ user }) => {
  const form = createForm({
    name: { value: user.name, validators: [(c) => !!c.value || 'Required'] },
    email: user.email,
  });
  return html`
    <form onsubmit=${form.submit((values) => console.log(values))}>
      <input formControl=${form.fields.name} />
      <input formControl=${form.fields.email} />
      <button>Save</button>
    </form>
  `;
});

const EditPage = component(() => {
  const user = signal<User | null>(null);
  fetch('/api/me')
    .then((res) => res.json())
    .then((data: User) => user.set(data));

  return html`<div>${Show(user, () => html`${EditForm({ user: user.peek()! })}`)}</div>`;
});
```

### Enabling Save only after a change

```ts
import { component, computed, createForm, html } from 'finewire';

const Settings = component(() => {
  const initial = { name: 'Ada', news: true };
  const form = createForm(initial);
  const changed = computed(() => form.values().name !== initial.name || form.values().news !== initial.news);

  return html`
    <form onsubmit=${form.submit((values) => console.log(values))}>
      <input formControl=${form.fields.name} />
      <input type="checkbox" formControl=${form.fields.news} />
      <button disabled=${() => !changed()}>Save</button>
    </form>
  `;
});
```

### A reusable field

Pass the field's signal to a child component:

```ts
import { component, createForm, html, type WritableSignal } from 'finewire';

const TextField = component<{ label: string; model: WritableSignal<string>; error: () => string }>(
  ({ label, model, error }) => html`
    <label>${label} <input formControl=${model} /></label>
    <small>${error}</small>
  `,
);

const Contact = component(() => {
  const form = createForm({ name: { value: '', validators: [(c) => !!c.value || 'Required'] } });
  return html`
    <form onsubmit=${form.submit(() => {})}>
      ${TextField({ label: 'Name', model: form.fields.name, error: () => form.error('name') })}
      <button>Send</button>
    </form>
  `;
});
```

### Repeating rows: fieldArray

Use `fieldArray` for a group of fields the user can add and remove. Each row has its own fields and validators.

```ts
import { component, createForm, fieldArray, For, html } from 'finewire';

const Order = component(() => {
  const form = createForm({
    customer: '',
    lines: fieldArray(
      {
        item: { value: '', validators: [(c) => !!c.value.trim() || 'Item is required'] },
        qty: { value: 1, validators: [(c) => c.value > 0 || 'At least 1'] },
      },
      {
        value: [{}], // start with one row of defaults
        validators: [(c) => c.value.length > 0 || 'Add at least one line'],
      },
    ),
  });
  const { lines } = form.fields;

  return html`
    <form onsubmit=${form.submit((values) => console.log(values))} novalidate>
      <input formControl=${form.fields.customer} aria-label="Customer" />

      ${For(
        lines.rows,
        (row) => row,
        (row) => html`<div>
          <input formControl=${row.fields.item} aria-label="Item" />
          <small>${() => row.error('item')}</small>
          <input type="number" formControl=${row.fields.qty} aria-label="Quantity" />
          <small>${() => row.error('qty')}</small>
          <button type="button" onclick=${() => lines.remove(row)}>Remove</button>
        </div>`,
      )}

      <p role="alert">${() => form.error('lines')}</p>
      <button type="button" onclick=${() => lines.push()}>Add line</button>
      <button>Order</button>
    </form>
  `;
});
```

`values().lines` is a plain array: `[{ item: 'tea', qty: 2 }]`.

| | |
|---|---|
| `fieldArray(row, { value?, validators? })` | `row` is written like `createForm`'s fields; `value` lists the starting rows; `validators` check the whole list |
| `form.fields.x.rows()` | the rows, each with `fields`, `values()`, `errors()`, `error()`, `invalid()`, `valid()` |
| `form.fields.x.push(values?)` | add a row; anything you leave out starts at its default |
| `form.fields.x.remove(row)` | remove a row |

- Use the row itself as the `For` key.
- In a row's validator, `control.values` holds that row's values.
- `form.valid()` is false if any row is invalid, and one submit reveals errors in every row.
- `form.errors()` lists the array's own error, not the errors inside rows.
- `form.reset()` restores the starting rows. `form.reset({ lines: [...] })` starts from those rows instead, which is how you fill the form to edit a saved record.
- The row definition decides the row's type. `value` may leave fields out.
- A row can contain another `fieldArray`.

### Multi-step forms

Create the form in a module so it keeps its values while steps come and go:

```ts
import { component, createForm, html, signal } from 'finewire';

const wizard = createForm({ name: '', city: '' });
const step = signal(1);

const NameStep = component(() => html`<input formControl=${wizard.fields.name} aria-label="Name" />
  <button type="button" onclick=${() => step.set(2)}>Next</button>`);
const CityStep = component(() => html`<input formControl=${wizard.fields.city} aria-label="City" />
  <button type="button" onclick=${() => step.set(1)}>Back</button>
  <button>Finish</button>`);

const Wizard = component(() => html`
  <form onsubmit=${wizard.submit((values) => console.log(values))}>
    ${() => (step() === 1 ? NameStep() : CityStep())}
  </form>
`);
```

Pressing Enter in a step with a single text field submits the whole form, so give the form validators for every field that is required.

A module-level form is shared and keeps its values until you call `reset()`. See [Sharing State](Sharing-State).

## Accessibility

- Give every control a `<label>` or `aria-label`.
- Connect messages to their field, and mark invalid fields:

```ts
import { component, createForm, html } from 'finewire';

const Accessible = component(() => {
  const form = createForm({
    email: { value: '', validators: [(c) => c.value.includes('@') || 'Enter a valid email'] },
  });
  return html`
    <form onsubmit=${form.submit(() => {})} novalidate>
      <label for="email">Email</label>
      <input
        id="email"
        type="email"
        aria-describedby="email-error"
        aria-invalid=${() => (form.error('email') ? 'true' : 'false')}
        formControl=${form.fields.email}
      />
      <p id="email-error" role="alert">${() => form.error('email')}</p>
      <button>Save</button>
    </form>
  `;
});
```

## Testing

Field signals can be set directly, so validation needs no DOM:

```ts
import { createForm } from 'finewire';

const form = createForm({ age: { value: 10, validators: [(c) => c.value >= 18 || 'Too young'] } });
console.assert(!form.valid());
form.fields.age.set(20);
console.assert(form.valid());
```

In DOM tests, set the value and dispatch the event the binding listens for: `input` for text and number fields, `change` for checkboxes, radios and selects.

## Limits

- `<button type="reset">` changes the controls without updating signals. Use `form.reset`.
- No nested field objects. Repeating groups use `fieldArray`; there's no array of single values without a field name.
- No async validators.
- No built-in "touched" or "dirty" state (see the recipes above).
- `model` and `formControl` are for `<input>`, `<select>` and `<textarea>`. They don't work with `contenteditable` or custom elements.
- Changing a radio's or option's `value` after it's created doesn't re-check it.
