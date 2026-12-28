# SPA skeleton: short design

Issue [#1](https://github.com/personal-tutor/personal-ai-tutor-frontend/issues/1). The issue holds the scope and the acceptance criteria, [design.md](../../design.md) holds the look. This file holds only how to build it.

## Intent

A base that every later screen is added to without changing its structure.

**Not goals:** real screens, PWA, CI, a theme switch. Also no abstractions that only a later feature would use.

## Approaches

| Approach                                                 | Trade-off                                  |
| -------------------------------------------------------- | ------------------------------------------ |
| **A (chosen)**: Claude builds the base, the user writes the GraphQL part | Slower, but the user learns GraphQL        |
| B: Claude builds everything and explains after           | Fastest, the user only reads GraphQL       |
| C: the user also writes the navigation                   | More practice, much slower                 |

## Folders

```text
src/
  app/         entry, providers, router, app shell, error boundary
  features/    one folder per section: today, topics, library, progress, settings, health
  shared/      ui/ (LoadingState, ErrorState), api/ (GraphQL client), styles/ (theme, base)
  mocks/       MSW handlers, used by tests and by local development
  gql/         generated types, committed, never edited by hand
```

A feature may import from `shared/`, not from another feature. `app/` puts features together. ESLint checks this.

## Decisions

- **Theme:** `shared/styles/theme.css`, the tokens from `design.md`. Stylelint forbids hex colours in every other file.
- **Navigation:** one component. CSS media queries make it a bottom bar, a side rail (600 px) or a side menu (1024 px). The list of sections is defined once and used by the router and the navigation.
- **GraphQL contract:** `schema.gql` in the repo root has `health { status }`, the same as backend issue #2. When the backend has its schema, this file is replaced by a copy.
- **API address:** the app calls `/graphql`. The dev server proxies it to `http://localhost:3000`; an environment variable changes the target.
- **Mocks:** `pnpm dev` uses the real backend. `pnpm dev:mock` answers from MSW, so the app works before the backend exists. Mocks are not part of the production build.
- **Errors:** a failed query shows an error inside its own block. A render error shows a fallback page from the error boundary.
- **Strictness:** `strict` and `noUncheckedIndexedAccess`; type-aware ESLint; no warnings allowed.
- **Versions:** current stable releases, locked in `pnpm-lock.yaml`; Node and pnpm versions written in `package.json`.

## Who writes what

The user writes the health query and the status block (`features/health`): loading, healthy, error and "Retry". Claude first explains with an example and writes the failing tests, then reviews the code. Claude does the rest.

## Packages

The tools of the issue, Stylelint, and what they need: `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `eslint-plugin-jsx-a11y`, `eslint-config-prettier`, `stylelint-config-standard`, `jsdom`, `@testing-library/user-event`, `@testing-library/jest-dom`.

## Checks

- `pnpm lint` (ESLint, Stylelint), `pnpm format:check` (Prettier), `pnpm typecheck`, `pnpm test`, `pnpm build`.
- Stylelint is added to `lefthook.yml` of this repo.
- By hand in a browser: widths 360, 800 and 1280 px, dark theme, keyboard.
