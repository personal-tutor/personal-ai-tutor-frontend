// The document cache of urql finds what a mutation changed by type names. An empty list has
// none, and `deleteTopic` returns only an ID, so queries and mutations of topics name the type.
export const TOPIC_CONTEXT = { additionalTypenames: ['Topic'] };
