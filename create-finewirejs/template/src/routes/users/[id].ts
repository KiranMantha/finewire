import { html, type RouteContext } from 'finewirejs';

export default (ctx: RouteContext) => html`
  <h1>User ${() => ctx.params().id}</h1>
  <a href=${() => `/users/${Number(ctx.params().id) + 1}`}>Next user</a>
`;
