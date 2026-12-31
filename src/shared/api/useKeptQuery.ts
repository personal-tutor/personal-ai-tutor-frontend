import { useState } from 'react';
import { useQuery, type AnyVariables, type UseQueryArgs } from 'urql';

/**
 * `useQuery` that keeps what it showed. urql drops the data when a later request for the same
 * variables fails, so a lost network would empty a screen that was already loaded.
 */
export function useKeptQuery<Data, Variables extends AnyVariables>(
  args: UseQueryArgs<Variables, Data>,
) {
  const [result, reexecute] = useQuery(args);
  const key = JSON.stringify(args.variables);
  const [kept, setKept] = useState<{ key: string; data: Data }>();
  // While it fetches, urql can still hold the data of other variables.
  const { data, fetching } = result;
  if (data !== undefined && !fetching && (kept?.data !== data || kept.key !== key)) {
    setKept({ key, data });
  }
  const shown = data ?? (kept?.key === key ? kept.data : undefined);
  return [{ ...result, data: shown }, reexecute] as const;
}
