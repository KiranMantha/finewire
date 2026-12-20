# Contributing to Finewire

Bug reports, fixes and documentation improvements are welcome.

## Before you start

For a new feature or an API change, [open an issue](https://github.com/KiranMantha/finewire/issues) first so we can agree on it. Finewire aims to stay small. Small fixes can go straight to a pull request.

For a bug, include a short code sample, what you expected, what happened, and your browser.

## Setup

You need Node 22.12 or later, or Node 24.

```bash
git clone https://github.com/KiranMantha/finewire.git
cd finewire
npm install
npm run dev     # demo app
npm test        # tests
```

## Layout

| Path | Contents |
|---|---|
| `src/framework/` | the library published as `finewire` |
| `src/routes/`, `src/main.ts` | demo app |
| `tests/` | Vitest tests |
| `create-finewire/` | the `npm create finewire` generator and its template |
| `docs/wiki/` | the [documentation site](https://kiranmantha.github.io/finewire/) |

## Pull requests

1. Fork the repo and branch from `main`.
2. Add a test that fails without your change.
3. Update `docs/wiki/` if behaviour or the API changes.
4. Run `npm test`, `npm run build` and `npm run build:demo`. CI runs the same checks.

Tests that depend on how a browser parses HTML should use `// @vitest-environment jsdom`, as in `tests/parser.test.ts`.

Keep each commit to one change, and start its message with:

- `fix:` for bug fixes
- `feat:` for new features and improvements
- `chore:` for internal changes, such as cleanup or tooling

## License

Contributions are released under the [MIT license](LICENSE).
