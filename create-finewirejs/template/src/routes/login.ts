import { createForm, html, type RouteContext } from 'finewirejs';
import { auth } from '../services/auth';

export default (ctx: RouteContext) => {
  const form = createForm({
    name: { value: '', validators: [(c) => !!c.value.trim() || 'Enter your name'] },
  });
  const signIn = ({ name }: { name: string }) => {
    auth.login(name.trim());
    const next = ctx.query().next ?? '/dashboard';
    // only follow paths on this site, so a crafted link can't redirect elsewhere
    ctx.navigate(/^\/(?![/\\])/.test(next) ? next : '/dashboard');
  };

  return html`
    <h1>Sign in</h1>
    <form onsubmit=${form.submit(signIn)}>
      <label for="name">Name</label>
      <input id="name" formControl=${form.fields.name} />
      <p class="error" role="alert">${() => form.error('name')}</p>
      <button>Sign in</button>
    </form>
  `;
};
