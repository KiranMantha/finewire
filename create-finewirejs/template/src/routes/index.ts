import { html } from 'finewirejs';
import { Counter } from '../components/counter';

export default () => html`
  <h1>Welcome to Finewire</h1>
  <p>Edit <code>src/routes/index.ts</code> to get started.</p>
  ${Counter()}
`;
