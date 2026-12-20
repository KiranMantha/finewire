import {
  computed,
  component,
  createForm,
  For,
  html,
  Show,
  signal,
  type WritableSignal,
  type ReadonlySignal
} from '../framework';

var seq = 1;
var makeTask = (title: string, tag: string) => ({
  id: seq++,
  title,
  tag,
  done: signal(false),
});
type Task = ReturnType<typeof makeTask>;

var TaskRow = component(({ task, onRemove }: { task: Task; onRemove: (id: number) => void }) => {
  return html`<li class=${() => (task.done() ? 'row done' : 'row')}>
    <input type="checkbox" model=${task.done} />
    <span class="title">${task.title}</span>
    <span class="tag">${task.tag}</span>
    <button class="x" onclick=${() => onRemove(task.id)}>✕</button>
  </li>`;
});

var FilterBar = component(({ filter, counts }: { filter: WritableSignal<string>; counts: ReadonlySignal<{ all: number; done: number; active: number; }> }) => {
  const chip = (id: string, label: string) => html`<button
    class=${() => (filter() === id ? 'chip active' : 'chip')}
    onclick=${() => filter.set(id)}
  >
    ${label} <b>${() => counts()[id as keyof { all: number; done: number; active: number; }]}</b>
  </button>`;
  return html`<div class="chips">
    ${() => chip('all', 'All')} ${() => chip('active', 'Active')}
    ${() => chip('done', 'Done')}
  </div>`;
});

var AddForm = component(({ onAdd }: { onAdd: (title: string, tag: string) => void }) => {
  const form = createForm({
    title: { value: '', validators: [(c) => !!c.value.trim() || 'Enter a task first'] },
    tag: 'general',
  });
  const add = ({ title, tag }: { title: string; tag: string }) => {
    onAdd(title.trim(), tag);
    form.reset(); // also hides the errors again
    form.fields.tag.set(tag); // keep the chosen tag for the next task
  };
  return html`<form onsubmit=${form.submit(add)}>
    <div class="add">
      <input class="grow" placeholder="add a task…" aria-label="Task" formControl=${form.fields.title} />
      <select aria-label="Tag" formControl=${form.fields.tag}>
        <option value="general">general</option>
        <option value="work">work</option>
        <option value="home">home</option>
      </select>
      <button class="primary">Add</button>
    </div>
    <p class="error" role="alert">${() => form.error('title')}</p>
  </form>`;
});

var appSetupRuns = 0;

var App = component((_props, ctx) => {
  appSetupRuns++;
  const tasks = signal([
    makeTask('read the signals core', 'work'),
    makeTask('wire template holes to effects', 'work'),
    makeTask('water the plants', 'home'),
  ]);
  tasks()[0].done.set(true);
  const filter = signal('all');
  const counts = computed(() => {
    const list = tasks();
    const done = list.filter((t) => t.done()).length;
    return { all: list.length, done, active: list.length - done };
  });
  const visible = computed(() => {
    const f = filter();
    return tasks().filter((t) =>
      f === 'all' ? true : f === 'done' ? t.done() : !t.done()
    );
  });
  const add = (title: string, tag: string) => tasks.set([...tasks(), makeTask(title, tag)]);
  const remove = (id: number) => tasks.set(tasks().filter((t) => t.id !== id));
  const clearDone = () => tasks.set(tasks().filter((t) => !t.done()));
  ctx.onMount(() => {
    const t = setInterval(() => { }, 6e4);
    return () => clearInterval(t);
  });
  return html`<section class="app">
    <header>
      <h1>Tasks</h1>
      <span class="sub"
        >${() => counts().active} active · ${() => counts().all}
        total</span
      >
    </header>

    ${AddForm({ onAdd: add })}
    ${FilterBar({ filter, counts })}

    <ul class="list">
      ${For(
    visible,
    (t) => t.id,
    (t) => TaskRow({ task: t, onRemove: remove })
  )}
    </ul>

    ${Show(
    () => visible().length === 0,
    () => html`<p class="empty">nothing here</p>`
  )}

    <footer>
      <button
        class="ghost"
        disabled=${() => counts().done === 0}
        onclick=${clearDone}
      >
        Clear completed
      </button>
      <span class="proof"
        >App setup ran <b>${() => appSetupRuns}</b>× — updates re-run
        zero component code</span
      >
    </footer>
  </section>`;
});

export default () => {
  return html`
    <h1>Home Route</h1>
    ${App()}
  `;
};
