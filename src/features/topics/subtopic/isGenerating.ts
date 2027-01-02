import type { SubtopicQuery } from '@/gql/graphql';

/** Whether a run goes on at the server, so the page asks again. */
export function isGenerating({ state, generation }: SubtopicQuery['subtopic']) {
  return !generation?.errorCode && (Boolean(generation?.step) || state === 'GENERATING');
}
