import { createForm, html, signal } from 'finewirejs';

export default () => {
  const sent = signal('');
  const form = createForm({
    email: { value: '', validators: [(c) => c.value.includes('@') || 'Enter a valid email'] },
  });

  return html`
    <h1>Contact</h1>
    <form onsubmit=${form.submit(({ email }) => sent.set(email))} novalidate>
      <label for="email">Email</label>
      <input id="email" type="email" formControl=${form.fields.email} />
      <p class="error" role="alert">${() => form.error('email')}</p>
      <button>Send</button>
    </form>
    <p>${() => (sent() ? `Thanks, ${sent()}` : '')}</p>
  `;
};
