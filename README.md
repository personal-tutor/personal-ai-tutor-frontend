# Personal AI Tutor: frontend

The web app of a personal AI tutor: study a topic, practise it, and repeat it so it is not forgotten.

**Status:** the app skeleton is ready; the learning screens are not built yet. Progress is tracked in the [issues](https://github.com/personal-tutor/personal-ai-tutor-frontend/issues).

## Stack

- React single-page app built with Vite and TypeScript
- Installable on an Android phone as a PWA
- GraphQL to talk to the backend
- Mermaid for diagrams

It is made for a computer and a phone, for both short (5 minute) and long sessions.

## Run it

You need Node.js 24 or newer. Enable pnpm once with `corepack enable pnpm` (on Windows this needs an administrator terminal).

```bash
pnpm install
pnpm dev:mock   # without a backend: the browser answers the API calls
pnpm dev        # with the backend on http://localhost:3000 (set API_URL to change it)
```

Open the address that the command prints, usually http://localhost:5173.

| Command | What it does |
|---|---|
| `pnpm test` | run the tests (`pnpm test:watch` while you work) |
| `pnpm test:e2e` | run the browser tests in `e2e/` and save screenshots to `test-results/` |
| `pnpm lint` | ESLint and Stylelint (`pnpm lint:fix` fixes what it can) |
| `pnpm format:check` | check the formatting with Prettier (`pnpm format` rewrites the files) |
| `pnpm typecheck` | check the TypeScript types |
| `pnpm build` | build the production files into `dist/` |
| `pnpm codegen` | update the GraphQL types after a change of `schema.gql` or of a query |
| `pnpm schema:update` | replace `schema.gql` with the schema on `main` of the backend and run `pnpm codegen` |

### Browser for `pnpm test:e2e`

Install it once, and again after a change of the `@playwright/test` version. The version in the command below is the one in `package.json`: change both together. On Windows, run this from your home folder, not from the project:

```bash
cd ~
npx -y playwright@1.66.1 install --only-shell chromium
```

`schema.gql` is a copy of the schema of the [backend](https://github.com/personal-tutor/personal-ai-tutor-backend). The copy may be older than the backend. CI takes the schema on `main` of the backend and runs `pnpm codegen` and `pnpm typecheck` with it. It fails when the frontend cannot work with that schema, for example:

- a query uses a field that the backend does not have;
- the backend needs an argument or an input field that the frontend does not send;
- a changed type does not fit the code, such as a new enum value without a text.

New queries, types and output fields in the backend pass. Run `pnpm schema:update` and commit `schema.gql` and `src/gql` when you need them, or when this check fails. A change of behavior that the schema does not show is not checked.

If the tests stop with "out of memory", run them one file at a time: `pnpm test --no-file-parallelism`.

## Docs

- [Frontend design](docs/design.md)
- [UI design in Figma](https://www.figma.com/design/4y00WjfJAeESCkqpSwQy6o): screens, components and a clickable prototype
- [Main design](https://github.com/personal-tutor/claude-kit/blob/main/docs/product/ai-tutor-design.md): product and architecture

## Repositories

| Repository | What it holds |
|---|---|
| [backend](https://github.com/personal-tutor/personal-ai-tutor-backend) | API and AI service |
| frontend (this one) | Web app |
| [infrastructure](https://github.com/personal-tutor/personal-ai-tutor-infrastructure) | Cloud setup |
| [claude-kit](https://github.com/personal-tutor/claude-kit) | Shared Claude Code skills and settings |

## License

[Apache-2.0](LICENSE)
