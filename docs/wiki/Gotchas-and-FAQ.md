# Gotchas and FAQ

**Nothing updates.** You passed a value (`${count()}`) instead of a function (`${count}` or `${() => ...}`).

**Mutating an array or object does nothing.** Write a new one: `list.update((l) => [...l, x])`.

**A list row shows old data.** `For` renders each key once. Store changing fields in signals.

**A child component resets itself.** `${() => Child()}` creates a new child whenever something read in that hole changes. Use `${Child()}`, or `Show`.

## Known limits

**Select values.** `value=${x}` on a `<select>` is applied when `x` changes. If the options arrive later, for example after a fetch, mark the chosen one with `selected=${() => ...}` on the `<option>`.

**No server-side rendering or hydration.**

**No scroll handling.** The router doesn't restore scroll position or jump to `#anchors`.

**No sub-path deployment.** Routes must start at `/`.
