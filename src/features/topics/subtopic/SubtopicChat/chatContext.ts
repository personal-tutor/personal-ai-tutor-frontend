// The document cache of urql finds what a mutation changed by type names. An empty chat has no
// message, so the query names the type. Each visit asks the server again: an answer whose
// response was lost may be saved there.
export const MESSAGES_CONTEXT = {
  additionalTypenames: ['Message'],
  requestPolicy: 'cache-and-network' as const,
};

// The model writes while the request waits.
export const MODEL_TIMEOUT_MS = 120_000;
