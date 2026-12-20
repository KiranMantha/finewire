import { component, html, signal } from 'finewirejs';

export const Counter = component<{ start?: number }>(({ start = 0 }) => {
  const count = signal(start);
  return html`<button onclick=${() => count.update((n) => n + 1)}>Clicked ${count} times</button>`;
});
