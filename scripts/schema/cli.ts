// "node scripts/schema/cli.ts update": run by "pnpm schema:update" and by CI.
import { updateCopy } from './copy.ts';

const copyPath = new URL('../../schema.gql', import.meta.url);
try {
  if (process.argv[2] !== 'update') {
    throw new Error('Use: node scripts/schema/cli.ts update');
  }
  await updateCopy(copyPath);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
