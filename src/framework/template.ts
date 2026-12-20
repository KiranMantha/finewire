/**
 * finewire/template — fine-grained tagged-template renderer.
 * @packageDocumentation
 */

/**
 * A tiny fine-grained template-literal renderer built on the signals core.
 *
 * Thesis: `html` parses ONCE per call site. Dynamic holes that receive a
 * *function* (a signal reader / accessor) are wired to their own `effect`,
 * so a signal write patches exactly that DOM node -- no re-render, no VDOM diff.
 *
 * Conventions (Solid-style):
 *   ${count}            -> reactive if it's a function accessor
 *   ${() => a() * 2}    -> reactive derived expression
 *   ${"static"}         -> written once, never tracked
 *   class=${fn}         -> reactive attribute
 *   ?disabled=${fn}     -> reactive boolean attribute
 *   .value=${fn}        -> reactive property
 *   @click=${handler}   -> event listener (NOT reactive)
 *   model=${signal}     -> two-way binding on input, select and textarea
 *   formControl=${field} -> the same, for a createForm field
 */

import { bind, effect, onCleanup, resolve, type WritableSignal } from './signals.ts';
import { assertTemplate } from './validate.ts';

/** Dev flag: when true, html`` templates are structurally validated once per
 *  call site and throw a located error if malformed. Set false in production. */
export let DEV = true;
export const setDev = (on: boolean): void => { DEV = on; };

const M0 = '\uFFFF';
const marker = (i: number) => `${M0}${i}${M0}`;
const markerRe = /\uFFFF(\d+)\uFFFF/g;
const wholeMarkerRe = /^\uFFFF(\d+)\uFFFF$/;
// Comments, raw-text elements and tags are matched only to be skipped; what is
// left for the last branch is a hole in text position.
const tokenRe =
  /<!--[\s\S]*?-->|<(textarea|title|style|script)\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/\1\s*>|<\/?[a-z](?:[^>"']|"[^"]*"|'[^']*')*>|\uFFFF(\d+)\uFFFF/gi;

export interface TemplateResult {
  readonly _strings: TemplateStringsArray;
  readonly _values: unknown[];
  key?: unknown;
}
const isResult = (v: unknown): v is TemplateResult =>
  !!v && typeof v === 'object' && '_strings' in (v as object);

const validated = new WeakSet<TemplateStringsArray>();

export function html(strings: TemplateStringsArray, ...values: unknown[]): TemplateResult {
  if (DEV && !validated.has(strings)) {
    validated.add(strings);      // once per call site, then free
    assertTemplate(strings);     // throws a located SyntaxError on malformed markup
  }
  return { _strings: strings, _values: values };
}
export function keyed(k: unknown, result: TemplateResult): TemplateResult {
  result.key = k;
  return result;
}

// -- compile (once per call site, cached by strings identity) ---------------

type AttrPart = {
  kind: 'attr' | 'bool' | 'prop' | 'event' | 'auto' | 'model';
  el: Element;
  index: number;
  name: string;
  template: string;
  holes: number[];
};
type ChildDef = { index: number; hole: number };
type Compiled = { content: DocumentFragment; attrDefs: Omit<AttrPart, 'el'>[]; childDefs: ChildDef[] };

const cache = new WeakMap<TemplateStringsArray, Compiled>();

function* dfs(node: Node): Generator<Node> {
  yield node;
  for (const child of Array.from(node.childNodes)) yield* dfs(child);
}
function flatIndex(frag: DocumentFragment): Node[] {
  const out: Node[] = [];
  for (const child of Array.from(frag.childNodes)) for (const n of dfs(child)) out.push(n);
  return out;
}

function compile(strings: TemplateStringsArray): Compiled {
  const hit = cache.get(strings);
  if (hit) return hit;

  if (DEV) assertTemplate(strings); // located error on malformed markup, once per call site

  let joined = strings[0];
  for (let i = 0; i < strings.length - 1; i++) joined += marker(i) + strings[i + 1];
  // A hole between tags becomes a comment: the parser moves stray text out of
  // tables, but leaves comments where they are.
  const src = joined.replace(tokenRe, (token, _raw, hole) => (hole ? `<!--${token}-->` : token));

  const tpl = document.createElement('template');
  tpl.innerHTML = src;
  const content = tpl.content;

  // Pass 1: collect attribute parts (keep element ref) + text nodes to split.
  const attrs: AttrPart[] = [];
  const texts: Text[] = [];
  const childMarks: { comment: Comment; hole: number }[] = [];
  for (const node of flatIndex(content)) {
    if (node.nodeType === 1) {
      const el = node as Element;
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name;
        const value = attr.value;
        // Only on form controls: elsewhere `model` is an ordinary attribute, so
        // custom elements keep their own. (The parser lowercases formControl.)
        const binding = (name === 'model' || name === 'formcontrol') &&
          value.includes(M0) && /^(input|select|textarea)$/i.test(el.tagName);
        const special = name[0] === '@' || name[0] === '.' || name[0] === '?';
        if (!special && !value.includes(M0)) continue;

        const holes: number[] = [];
        let m: RegExpExecArray | null;
        markerRe.lastIndex = 0;
        while ((m = markerRe.exec(value))) holes.push(Number(m[1]));

        let kind: AttrPart['kind'] = 'auto';
        let clean = name;
        if (binding) { kind = 'model'; }
        else if (name[0] === '@') { kind = 'event'; clean = name.slice(1); }
        else if (name[0] === '.') { kind = 'prop'; clean = name.slice(1); }
        else if (name[0] === '?') { kind = 'bool'; clean = name.slice(1); }
        // The HTML parser lowercases names; property and event names are
        // case-sensitive, so read them back from the source.
        if ((kind === 'prop' || kind === 'event') && holes.length) {
          const written = /([^\s"'=<>\/]+)\s*=\s*(?:"[^"]*|'[^']*|[^\s"'>]*)$/.exec(strings[holes[0]])?.[1];
          if (written?.toLowerCase() === name) clean = written.slice(1);
        }
        // NOTE: every dynamic attribute (incl. on*) is removed from the compiled
        // template below, so a marker can never survive as an inline handler.

        attrs.push({ kind, el, index: -1, name: clean, template: value, holes });
        el.removeAttribute(name);
      }
    } else if (node.nodeType === 3 && (node as Text).data.includes(M0)) {
      texts.push(node as Text);
    } else if (node.nodeType === 8) {
      const hole = wholeMarkerRe.exec((node as Comment).data)?.[1];
      if (hole) {
        (node as Comment).data = '';
        childMarks.push({ comment: node as Comment, hole: Number(hole) });
      }
    }
  }

  // Pass 2: split raw-text content (textarea etc.) -> text + comment markers.
  for (const node of texts) {
    const parent = node.parentNode!;
    const parts = node.data.split(markerRe);
    for (let i = 0; i < parts.length; i++) {
      if (i % 2 === 0) {
        if (parts[i]) parent.insertBefore(document.createTextNode(parts[i]), node);
      } else {
        const c = document.createComment('');
        parent.insertBefore(c, node);
        childMarks.push({ comment: c, hole: Number(parts[i]) });
      }
    }
    parent.removeChild(node);
  }

  // Pass 3: final DFS indexing (elements never moved, so their identity holds).
  const nodes = flatIndex(content);
  const idx = new Map<Node, number>();
  nodes.forEach((n, i) => idx.set(n, i));

  const attrDefs = attrs.map(({ el, kind, name, template, holes }) => ({
    kind, name, template, holes, index: idx.get(el)!,
  }));
  const childDefs = childMarks.map(({ comment, hole }) => ({ index: idx.get(comment)!, hole }));

  const compiled: Compiled = { content, attrDefs, childDefs };
  cache.set(strings, compiled);
  return compiled;
}

// -- instantiate ------------------------------------------------------------

// Attributes that must stay attributes even though a same-named property exists.
const ALWAYS_ATTR = new Set(['class', 'style', 'role', 'is', 'list', 'form']);
// Properties that must be set as properties (live state, not just defaults).
const ALWAYS_PROP = new Set(['value', 'checked', 'selected', 'indeterminate', 'muted', 'srcObject', 'files']);

/** Set a value the way plain HTML/DOM would expect, with no special syntax. */
function setNatural(el: Element, name: string, v: unknown): void {
  if (ALWAYS_PROP.has(name)) {
    (el as any)[name] = name === 'value' ? (v ?? '') : v; // not the text "undefined"
    return;
  }
  if (!ALWAYS_ATTR.has(name) && !name.includes('-') && name in el) { (el as any)[name] = v; return; }
  if (v == null || v === false) el.removeAttribute(name);
  else el.setAttribute(name, v === true ? '' : String(v));
}

function fillAttr(el: Element, def: Compiled['attrDefs'][number], values: unknown[]) {
  const { kind, name, template, holes } = def;

  const compute = () => {
    // single-hole fast path preserves non-string values (fns, objects, booleans)
    if (holes.length === 1 && template === marker(holes[0])) {
      return resolve(values[holes[0]]);
    }
    return template.replace(markerRe, (_, h) => String(resolve(values[Number(h)])));
  };

  // ---- explicit event syntax: @click ----
  if (kind === 'event') {
    el.addEventListener(name, values[holes[0]] as EventListener);
    return;
  }

  if (kind === 'model') {
    bindModel(el as HTMLInputElement, values[holes[0]], name);
    return;
  }

  // ---- natural syntax: onclick=${fn} ----
  // Decided at instantiate time, when the actual value is known. A function in
  // an on* attribute is an event listener; anything else falls through to the
  // normal attribute/property path.
  if (kind === 'auto' && name.startsWith('on') && name.length > 2) {
    const v = values[holes[0]];
    // In an on* attribute a function is ALWAYS a listener, never an accessor —
    // the position disambiguates what `typeof v === 'function'` cannot.
    if (typeof v === 'function') {
      el.addEventListener(name.slice(2), v as EventListener);
      return;
    }
  }

  bind(holes.map((h) => values[h]), compute, (v) => {
    if (kind === 'prop') (el as any)[name] = v;
    else if (kind === 'bool') v ? el.setAttribute(name, '') : el.removeAttribute(name);
    else if (kind === 'auto') setNatural(el, name, v);
    else el.setAttribute(name, v as string);
  });
}

/** `model=` / `formControl=`: two-way binding between a signal and a control. */
function bindModel(el: HTMLInputElement, model: unknown, name: string): void {
  const attr = name === 'formcontrol' ? 'formControl' : name;
  const s = model as WritableSignal<unknown>;
  if (typeof s?.set !== 'function') throw new TypeError(`[finewire] ${attr} needs a writable signal`);
  const type = el.type;
  if (type === 'file') throw new TypeError(`[finewire] ${attr} does not work on file inputs; use onchange`);

  const select = el as unknown as HTMLSelectElement;
  const numeric = () => typeof s.peek() === 'number';
  const coerce = (text: string) => (numeric() ? (text === '' ? NaN : Number(text)) : text);

  const read = (): unknown => {
    if (type === 'checkbox') return el.checked;
    if (type === 'select-multiple') return Array.from(select.selectedOptions, (o) => o.value);
    return coerce(el.value);
  };
  const write = (v: unknown): void => {
    if (type === 'checkbox') el.checked = !!v;
    else if (type === 'radio') el.checked = String(v) === el.value;
    else if (type === 'select-multiple') {
      for (const o of Array.from(select.options)) o.selected = (v as string[]).includes(o.value);
    }
    // rewriting an equal value would move the cursor, or turn "1." into "1"
    else if (!Object.is(coerce(el.value), v)) el.value = v == null || Number.isNaN(v) ? '' : String(v);
  };

  const event = type === 'checkbox' || type === 'radio' || type.startsWith('select') ? 'change' : 'input';
  el.addEventListener(event, () => s.set(read()));
  effect(() => write(s()));

  if (type.startsWith('select')) {
    // options that arrive later (after a fetch, say) still get selected
    const observer = new MutationObserver(() => write(s.peek()));
    observer.observe(el, { childList: true, subtree: true });
    onCleanup(() => observer.disconnect());
  }
}

function fillChild(anchor: Comment, value: unknown) {
  // The hole's content is whatever sits between these two comments, so nested
  // regions can change without anyone holding a stale node list.
  const start = document.createComment('');
  anchor.parentNode!.insertBefore(start, anchor);

  const set = (v: unknown) => reconcile(start, anchor, normalize(v));

  bind([value], () => resolve(value), set);
}

function normalize(v: unknown): Node[] {
  if (v == null || v === false || v === true) return [];
  if (Array.isArray(v)) return v.flatMap(normalize);
  if (isResult(v)) return instantiate(v);
  if (v instanceof Node) return [v];
  // A component instance ({ nodes, dispose }) embedded directly: `${Card()}`.
  // Its owner is already parented to the enclosing component, so disposal
  // cascades — we only need its nodes here. Duck-typed to avoid a cyclic import.
  if (isComponentInstance(v)) return span(v.nodes);
  return [document.createTextNode(String(v))];
}

const isComponentInstance = (v: unknown): v is { nodes: Node[] } =>
  !!v && typeof v === 'object' && Array.isArray((v as { nodes?: unknown }).nodes)
    && typeof (v as { dispose?: unknown }).dispose === 'function';

/**
 * Every node from the first to the last of `nodes`. A template's first and last
 * nodes never change, but dynamic content between them does.
 */
export function span(nodes: Node[]): Node[] {
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  if (first === last || !first.parentNode || first.parentNode !== last.parentNode) return nodes;
  const out: Node[] = [];
  for (let n: Node | null = first; n && n !== last; n = n.nextSibling) out.push(n);
  out.push(last);
  return out;
}

// Keyed-ish reconcile: reuse nodes by referential identity, order before anchor.
function reconcile(start: Comment, anchor: Comment, newNodes: Node[]): void {
  const parent = anchor.parentNode!;
  const keep = new Set(newNodes);
  // Removed nodes go to a fragment, not nowhere: a cached instance stays whole
  // and its holes keep a parent to update into.
  const removed = document.createDocumentFragment();
  for (let n = start.nextSibling!; n !== anchor; ) {
    const next = n.nextSibling!;
    if (!keep.has(n)) removed.appendChild(n);
    n = next;
  }
  // Back to front, touching only nodes that are out of place.
  const focused = document.activeElement as HTMLElement | null;
  let ref: Node = anchor;
  for (let i = newNodes.length - 1; i >= 0; i--) {
    const n = newNodes[i];
    if (n.parentNode !== parent || n.nextSibling !== ref) parent.insertBefore(n, ref);
    ref = n;
  }
  // moving a node blurs it
  if (focused?.isConnected && document.activeElement !== focused) focused.focus();
}

export function instantiate(result: TemplateResult): Node[] {
  const { content, attrDefs, childDefs } = compile(result._strings);
  // importNode, not cloneNode: holes are filled right away, so custom elements
  // must already belong to the live document.
  const frag = document.importNode(content, true);
  const nodes = flatIndex(frag);

  // children first: <select value=${x}> needs its options to exist
  for (const def of childDefs) fillChild(nodes[def.index] as Comment, result._values[def.hole]);
  // two-way bindings go last: it reads type, value and multiple, which may be dynamic
  const models = attrDefs.filter((d) => d.kind === 'model');
  for (const def of attrDefs) {
    if (def.kind !== 'model') fillAttr(nodes[def.index] as Element, def, result._values);
  }
  for (const def of models) fillAttr(nodes[def.index] as Element, def, result._values);

  return Array.from(frag.childNodes);
}

export function render(result: TemplateResult, container: Element): void {
  container.textContent = '';
  for (const n of span(instantiate(result))) container.appendChild(n);
}