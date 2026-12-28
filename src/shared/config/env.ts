// The only place that reads import.meta.env. Add each new variable here, with its check.
// Plain constants, not an object: the build can then drop the code behind a false flag.
export const IS_MOCK = import.meta.env.MODE === 'mock';
