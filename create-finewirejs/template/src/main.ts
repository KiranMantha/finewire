import { buildRoutes, component, createRouter, getNotFound, html, mount, setDev, type PageModule } from 'finewirejs';
import './style.css';

setDev(import.meta.env.DEV); // template checks in development only

const modules = import.meta.glob('./routes/**/*.ts', { eager: true }) as Record<string, PageModule>;
const router = createRouter(buildRoutes(modules), { notFound: getNotFound(modules) });

const outlet = document.createElement('main');
const Layout = component(
  () => html`
    <nav>
      <a href="/">Home</a>
      <a href="/contact">Contact</a>
      <a href="/users/1">A user</a>
      <a href="/dashboard">Dashboard</a>
    </nav>
    ${outlet}
  `,
);

mount(Layout(), document.getElementById('root')!);
router.mount(outlet);
