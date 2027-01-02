# Frontend code conventions

Read the [general conventions](https://github.com/personal-tutor/claude-kit/blob/main/skills/code-conventions/SKILL.md) first. Tool choices are confirmed in the skeleton task (#1).

## TypeScript and React

- `strict` mode. No `any`.
- Function components and hooks only.
- Components: `PascalCase.tsx`. Hooks: `useSomething.ts`.
- Keep state close to where it is used. Do not copy server data into local state.
- GraphQL types are generated from the schema, not written by hand.
- Every data view has loading, empty and error states.
- Lint and format: ESLint and Prettier. Tests: Vitest and Testing Library, by user behavior.

## Files and folders

- Folders by feature (`features/quiz/`); shared pieces in `shared/`.
- A feature with more than one screen is split by screen: a subfolder for each screen (`features/topics/list/`), and `common/` for files that two or more screens use. A screen is a page with its own route.
- A component with two or more files (component, styles, test, private files) has its own folder (`ExerciseSession/CardExercise/`). Its tests and styles stay in it.
- A folder is not nested again when it holds only one component: a screen folder is the folder of its page.
- A component, hook or helper used by one component lives in the folder of that component. When more use it, it moves to their nearest common folder.
- A folder with more than 12 items (files and folders) is split by what the files do.
- Dependencies go one way: `app/` -> `features/` -> `shared/`. A feature does not import another feature (ESLint checks it).
- No `index.ts` that only re-exports. Import from the file itself.
- Imports: `./` and `../` for one level, `@/` for anything higher.

## Browser tests

- A change of a screen has an e2e test in `e2e/` (Playwright, `pnpm test:e2e`). Each test of a screen saves a full-page screenshot.
- CI does not run these tests, so run them before a push.
- The author looks at the screenshots on both widths, `desktop` and `phone`, and compares them with the Figma screen, when the ticket has one.
- Do not change the Playwright version without asking: the installed browser must match it.
- When the browser is missing, ask the user and do not download it. An unattended session stops with a question and does not spend its tries.

## UI

- Mobile first; check a phone and a desktop width.
- Semantic HTML, keyboard access, visible focus, labels on inputs, WCAG AA contrast.
- Colors, spacing and fonts come from shared tokens.
- Colors are CSS variables from the theme file (`docs/design.md`); no hex values in components.
- Sanitize any HTML or Markdown from AI before showing it.
- Load heavy parts (Mermaid, code editor) only when needed.
