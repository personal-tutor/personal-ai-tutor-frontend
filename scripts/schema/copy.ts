// The copy of the backend schema in this repo: how to compare it and how to replace it.
import { readFile, writeFile } from 'node:fs/promises';

// The repo of the backend is public, so the download needs no token.
const backendSchemaUrl =
  'https://raw.githubusercontent.com/personal-tutor/personal-ai-tutor-backend/main/schema.gql';

const note = `# DO NOT EDIT: a copy of schema.gql of personal-ai-tutor-backend.
# It describes the API. "pnpm codegen" makes the TypeScript types from it.
`;

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

function normalizeLineEndings(text: string): string {
  return text.replaceAll('\r\n', '\n');
}

// The comments at the top (our note, the header of the backend) are not part of the API.
function withoutTopComments(schema: string): string {
  const lines = normalizeLineEndings(schema).split('\n');
  const start = lines.findIndex((line) => line.trim() !== '' && !line.startsWith('#'));
  return start === -1 ? '' : lines.slice(start).join('\n').trimEnd();
}

async function downloadBackendSchema(fetchSchema: Fetch): Promise<string> {
  try {
    const response = await fetchSchema(backendSchemaUrl, { signal: AbortSignal.timeout(30_000) });
    if (!response.ok) {
      throw new Error(`HTTP ${String(response.status)}`);
    }
    const schema = await response.text();
    if (withoutTopComments(schema) === '') {
      throw new Error('the file is empty');
    }
    return schema;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`Cannot download the backend schema from ${backendSchemaUrl}: ${reason}`, {
      cause: error,
    });
  }
}

export async function checkCopy(copyPath: string | URL, fetchSchema: Fetch = fetch): Promise<void> {
  const backendSchema = await downloadBackendSchema(fetchSchema);
  const copy = await readFile(copyPath, 'utf8');
  if (withoutTopComments(copy) !== withoutTopComments(backendSchema)) {
    throw new Error(
      'schema.gql differs from the schema on main of the backend. Run "pnpm schema:update" and commit schema.gql and src/gql.',
    );
  }
}

export async function updateCopy(
  copyPath: string | URL,
  fetchSchema: Fetch = fetch,
): Promise<void> {
  const backendSchema = await downloadBackendSchema(fetchSchema);
  await writeFile(copyPath, `${note}${normalizeLineEndings(backendSchema).trimEnd()}\n`);
}
