import { html } from 'finewirejs';
import { auth } from '../../services/auth';

export default () => html`
  <h1>Dashboard</h1>
  <p>Signed in as ${auth.user}</p>
  <button onclick=${auth.logout}>Sign out</button>
`;
