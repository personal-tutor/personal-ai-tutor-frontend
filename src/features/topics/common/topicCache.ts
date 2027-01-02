// The document cache of urql finds what a mutation changed by type names. An empty list has
// none, and `deleteTopic` returns only an ID, so queries and mutations of topics name the type.
//
// Each visit also asks the server again: a change can be done there although its answer was
// lost, or be made on another device.
export const TOPIC_CONTEXT = {
  additionalTypenames: ['Topic'],
  requestPolicy: 'cache-and-network' as const,
};

export const SUBTOPIC_CONTEXT = {
  additionalTypenames: ['Subtopic'],
  requestPolicy: 'cache-and-network' as const,
};
