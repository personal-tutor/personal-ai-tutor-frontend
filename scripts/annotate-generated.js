// Adds a short note to each file that `pnpm codegen` writes. Codegen runs this script itself.
import { readFileSync, writeFileSync } from 'node:fs';
import { URL } from 'node:url';

const notes = {
  'graphql.ts': 'TypeScript types and documents of the queries.',
  'gql.ts': 'The graphql() function: it gives each query in the code its types.',
  'fragment-masking.ts': 'Helpers for GraphQL fragments: a component reads only its own fields.',
  'index.ts': 'The entry of this folder: import from "@/gql".',
};

for (const [file, note] of Object.entries(notes)) {
  const path = new URL(`../src/gql/${file}`, import.meta.url);
  const header = `// GENERATED FILE, DO NOT EDIT: "pnpm codegen" writes it again.\n// ${note}\n`;
  const content = readFileSync(path, 'utf8');
  if (!content.startsWith(header)) {
    writeFileSync(path, header + content);
  }
}
