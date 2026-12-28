# SPA Skeleton Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A React SPA that runs, has adaptive navigation and the theme, and shows the health of the GraphQL API.

**Architecture:** `app/` holds the entry, providers, router and shell; `features/` one folder per section; `shared/` what features reuse. urql calls `/graphql`; MSW answers it in tests and in `dev:mock`.

**Tech Stack:** pnpm, Vite 8, React 19, TypeScript 6.0, React Router, urql, GraphQL Code Generator (client preset), CSS Modules, Fontsource, Lucide, Vitest, Testing Library, MSW, ESLint 9, Prettier, Stylelint.

**Spec:** [design](../specs/2026-12-28-spa-skeleton-design.md), issue #1, `docs/design.md`.

## Global Constraints

- TypeScript `~6.0` (typescript-eslint needs `<6.1.0`); ESLint `^9` (jsx-a11y does not support 10).
- `strict`, `noUncheckedIndexedAccess`; no `any`; ESLint runs with `--max-warnings 0`.
- Hex colours only in `src/shared/styles/theme.css`.
- A feature does not import another feature.
- Interface text is Ukrainian; code, comments and commits are simple English.
- Touch targets at least 48 px; visible focus; no horizontal scroll.
- Node 24, exact pnpm version in `packageManager`; `pnpm-lock.yaml` is committed.
- Conventional Commits. No push.

## Review Focus

- The API never answers: after a time limit the block shows the error and "Retry", not loading forever (test in Task 5).
- `/graphql` answers 200 with HTML (a login page): error state, no crash (test in Task 5).
- "Retry" while the API is still down: loading again, then the error again (test in Task 5).
- Reload on `/topics` or `/topics/`: the same section opens and is marked active (test in Task 3).
- A 320 px screen: the four labels of the bottom bar fit (browser check in Task 6).

---

### Task 1: Toolchain

**Files:**
- Create: `package.json`, `index.html`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `eslint.config.js`, `.prettierrc.json`, `.prettierignore`, `stylelint.config.js`, `.gitattributes`, `.nvmrc`, `src/app/main.tsx`, `src/test/setup.ts`
- Modify: `lefthook.yml`

**Interfaces:**
- Produces: scripts `dev`, `dev:mock`, `build`, `preview`, `lint`, `lint:fix`, `typecheck`, `test`, `codegen`; path alias `@/` for `src/`.

- [ ] **Step 1:** `corepack enable pnpm`; write `package.json` with `packageManager` and `engines.node >=24`; install with `pnpm add` and `pnpm add -D`, only the packages of the spec.
- [ ] **Step 2:** Configure TypeScript (root has only `references`; both referenced configs set `noEmit`), Vite, Vitest (`jsdom`, setup file), ESLint (type-aware, react-hooks, react-refresh, jsx-a11y, prettier, `no-restricted-imports` between features), Prettier (`endOfLine: lf`), Stylelint (`stylelint-config-standard`, `color-no-hex`, off for `theme.css`).
- [ ] **Step 3:** Add a `stylelint` pre-commit job for `*.css` to `lefthook.yml`.
- [ ] **Step 4:** Run `pnpm lint && pnpm typecheck && pnpm build`. Expected: exit 0.
- [ ] **Step 5:** Commit `chore: set up the toolchain (#1)`.

### Task 2: Theme and base styles

**Files:**
- Create: `src/shared/styles/theme.css`, `src/shared/styles/base.css`, `src/shared/styles/fonts.ts`
- Modify: `src/app/main.tsx`

**Interfaces:**
- Produces: the `--color-*` variables of `docs/design.md`; `--font-ui`, `--font-reading`, `--font-code`; `--space-1..8` (steps of 4 px); `--text-14|16|18|22|28`; `--radius-control` 8px, `--radius-panel` 12px; `--touch-target` 48px.

- [ ] **Step 1:** Copy the theme block of `docs/design.md` into `theme.css`, add the other tokens.
- [ ] **Step 2:** `base.css`: box sizing, body colours and font, `:focus-visible` outline with `--color-primary`, reduced motion. `fonts.ts` imports the latin and cyrillic weights 400 and 600.
- [ ] **Step 3:** Run `pnpm lint && pnpm build`. Expected: exit 0.
- [ ] **Step 4:** Commit `feat: add the theme (#1)`.

### Task 3: App shell, navigation and routes

**Files:**
- Create: `src/app/{App,AppShell,Navigation,ErrorPage,NotFoundPage}.tsx` with CSS Modules, `src/app/sections.ts`, `src/app/routes.tsx`, `src/features/{today,topics,library,progress,settings}/*Page.tsx`
- Test: `src/app/routes.test.tsx`, `src/app/ErrorPage.test.tsx`

**Interfaces:**
- Produces: `sections: readonly { path: string; label: string; icon: LucideIcon }[]`; `routes: RouteObject[]`; `App(): JSX.Element`; `TodayPage(): JSX.Element`.

- [ ] **Step 1:** Write failing tests with `createMemoryRouter(routes, { initialEntries })`:
  - `shows the four sections in the navigation`: links "Сьогодні", "Теми", "Бібліотека", "Прогрес".
  - `marks the section of the current address`: at `/topics` and at `/topics/`, link "Теми" has `aria-current="page"`, the others do not.
  - `opens a section with the keyboard`: tab to "Бібліотека", Enter, heading "Бібліотека".
  - `opens settings from the top bar`: link "Налаштування", heading "Налаштування".
  - `shows a not found page with a way back`: at `/nope`, heading "Сторінку не знайдено", link "На Сьогодні" with `href="/"`.
  - `shows a fallback instead of a blank screen`: a route that throws shows role `alert` (route `errorElement`, because the data router catches render errors itself).
- [ ] **Step 2:** Run `pnpm test`. Expected: FAIL, modules not found.
- [ ] **Step 3:** Implement. One `Navigation`; CSS media queries at 600 px and 1024 px. A skip link to the content.
- [ ] **Step 4:** Run `pnpm test && pnpm lint && pnpm typecheck`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: add the app shell and routes (#1)`.

### Task 4: GraphQL client, types and mocks

**Files:**
- Create: `schema.gql`, `codegen.ts`, `src/shared/api/client.ts`, `src/mocks/{handlers,server,browser}.ts`, `mock-public/mockServiceWorker.js`, `src/gql/` (generated)
- Modify: `vite.config.ts`, `src/app/App.tsx`, `src/app/main.tsx`, `src/test/setup.ts`

**Interfaces:**
- Produces: `createClient(): Client` (urql, url `/graphql`); `server` (MSW for Node); `graphql` tagged function from `@/gql`; default mock answer `{ health: { status: 'ok' } }` for query name `Health`.

- [ ] **Step 1:** `schema.gql`: `type Health { status: String! }`, `type Query { health: Health! }`.
- [ ] **Step 2:** Proxy `/graphql` to `process.env.API_URL ?? 'http://localhost:3000'`. In mode `mock`, `publicDir` is `mock-public` and `main.tsx` starts the worker before render.
- [ ] **Step 3:** MSW server in the test setup with `onUnhandledRequest: 'error'`.
- [ ] **Step 4:** Run `pnpm test && pnpm typecheck && pnpm build`. Expected: PASS, and `dist/` has no `mockServiceWorker.js`.
- [ ] **Step 5:** Commit `feat: add the GraphQL client and mocks (#1)`.

`codegen` needs one query in the code, so its first run is in Task 5.

### Task 5: Health status block (the user writes the code)

**Files:**
- Create: `src/features/health/HealthStatus.tsx`, `HealthStatus.module.css`, `health.ts` (query)
- Modify: `src/features/today/TodayPage.tsx` (put there by `routes.tsx`, so that features stay apart)
- Test: `src/features/health/HealthStatus.test.tsx`

**Interfaces:**
- Consumes: `createClient()`, `server`, `graphql` from `@/gql`.
- Produces: `HealthStatus(): JSX.Element`.

- [ ] **Step 1 (Claude):** Create the stub component and these failing tests:
  - `shows loading while the request runs`: role `status`, text "Перевіряю зв’язок…".
  - `shows that the server works`: text "Сервер працює".
  - `shows an error with a retry button when the request fails`: network error, GraphQL error, HTML answer and `status: 'down'` each give role `alert` with "Немає зв’язку із сервером" and button "Спробувати ще раз".
  - `asks again after retry`: fail, then succeed, click, "Сервер працює".
  - `shows the error again when retry fails`.
  - `gives up on a request that never ends`: after 10 s (fake timers) the error shows.
- [ ] **Step 2 (Claude):** Explain query, codegen, `useQuery` and its states with an example. Check the urql API with Context7.
- [ ] **Step 3 (user):** Write the query, run `pnpm codegen`, write `HealthStatus`.
- [ ] **Step 4:** Run `pnpm test`. Expected: PASS.
- [ ] **Step 5 (Claude):** Review the code.
- [ ] **Step 6:** Commit `feat: show the API health on the start page (#1)`.

### Task 6: Docs and final check

**Files:**
- Modify: `README.md`, `CLAUDE.md`, `docs/design.md` (status line)

- [ ] **Step 1:** Write install, run, test, lint and codegen commands.
- [ ] **Step 2:** In a fresh clone run the README commands. Expected: the app opens.
- [ ] **Step 3:** In a browser check 320, 360, 800, 1280 px, dark theme, keyboard. Expected: no horizontal scroll.
- [ ] **Step 4:** Change `schema.gql`, run `pnpm codegen`, see the types change, undo.
- [ ] **Step 5:** `pnpm lint && pnpm typecheck && pnpm test && pnpm build`, all exit 0. Commit `docs: add run and test commands (#1)`.
