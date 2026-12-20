# Gotchas and FAQ

**Nothing updates.** You passed a value (`${count()}`) instead of a function (`${count}` or `${() => ...}`).

**Mutating an array or object does nothing.** Write a new one: `list.update((l) => [...l, x])`.

**A list row shows old data.** `For` renders each key once. Store changing fields in signals.

**A child component resets itself.** `${() => Child()}` creates a new child whenever something read in that hole changes. Use `${Child()}`, or `Show`.

## Known limits

**Tables.** A `${}` between table tags (inside `<table>`, `<tbody>` or `<tr>`) is moved outside the table by the browser's HTML parser, so rows from `For` don't render in place. Until this is fixed, build list layouts with other elements, for example CSS grid.

**Select options.** A `${}` directly inside `<select>` is rejected by template validation. Write the options out in the template.

**No server-side rendering or hydration.**

**No scroll handling.** The router doesn't restore scroll position or jump to `#anchors`.

**No sub-path deployment.** Routes must start at `/`.
