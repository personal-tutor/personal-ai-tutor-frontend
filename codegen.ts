import type { CodegenConfig } from '@graphql-codegen/cli';

const config: CodegenConfig = {
  schema: 'schema.gql',
  documents: ['src/**/*.{ts,tsx}', '!src/gql/**'],
  ignoreNoDocuments: true,
  generates: {
    './src/gql/': {
      preset: 'client',
      config: { useTypeImports: true },
    },
  },
  // The notes are added by a script, because a manual edit is lost on the next run.
  hooks: { afterAllFileWrite: ['node scripts/annotate-generated.js'] },
};

export default config;
