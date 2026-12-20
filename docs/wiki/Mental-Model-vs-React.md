# Mental Model vs React

In React a component function runs again on every change. In Finewire it runs once, and the functions you put in the template run again.

| React | Finewire |
|---|---|
| `useState` | `signal` |
| `useMemo` | `computed` |
| `useEffect(fn, deps)` | `effect(fn)` |
| `useEffect(fn, [])` | `onMount(fn)` |
| `useCallback`, `React.memo` | not needed |
| Context | a signal in a module |
| `{open && <X />}` | `Show(open, () => html...)` |
| `list.map` with `key` | `For(list, keyOf, render)` |

Two habits to unlearn:

- `const label = count() > 0 ? 'some' : 'none'` in setup is computed once. Write `const label = () => ...` or use `computed`.
- Destructuring a signal's value in setup freezes it. Pass the signal around and call it where you need the value.
