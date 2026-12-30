// "node scripts/schema/cli.ts check|update": run by the pnpm scripts and by CI.
// It uses only Node.js, so CI can run it without the dependencies.
import { checkCopy, updateCopy } from './copy.ts';

const copyPath = new URL('../../schema.gql', import.meta.url);
const commands = new Map([
  ['check', checkCopy],
  ['update', updateCopy],
]);

const command = commands.get(process.argv[2] ?? '');

try {
  if (!command) {
    throw new Error('Use: node scripts/schema/cli.ts check|update');
  }
  await command(copyPath);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
