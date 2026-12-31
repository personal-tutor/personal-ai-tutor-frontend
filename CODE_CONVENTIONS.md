# Frontend code conventions

Read the [general conventions](https://github.com/personal-tutor/claude-kit/blob/main/skills/code-conventions/SKILL.md) first. Tool choices are confirmed in the skeleton task (#1).

## TypeScript and React

- `strict` mode. No `any`.
- Function components and hooks only.
- Folders by feature (`features/quiz/`); shared pieces in `shared/`.
- A feature with more than one screen is split by screen: a subfolder for each screen (`features/topics/list/`), and `common/` for files that two or more screens use. Styles and tests stay next to their component. A screen is a page with its own route.
- Components: `PascalCase.tsx`. Hooks: `useSomething.ts`.
- Keep state close to where it is used. Do not copy server data into local state.
- GraphQL types are generated from the schema, not written by hand.
- Every data view has loading, empty and error states.
- Lint and format: ESLint and Prettier. Tests: Vitest and Testing Library, by user behavior.

## UI

- Mobile first; check a phone and a desktop width.
- Semantic HTML, keyboard access, visible focus, labels on inputs, WCAG AA contrast.
- Colors, spacing and fonts come from shared tokens.
- Colors are CSS variables from the theme file (`docs/design.md`); no hex values in components.
- Sanitize any HTML or Markdown from AI before showing it.
- Load heavy parts (Mermaid, code editor) only when needed.
