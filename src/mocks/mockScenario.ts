/**
 * What the mocks of progress and spend answer. By hand: add `?mock=empty`, `?mock=limit` or
 * `?mock=failure` to the address that `pnpm dev:mock` opens.
 */
export type MockScenario = 'data' | 'empty' | 'limit' | 'failure';

let scenario: MockScenario = 'data';
const failed = new Set<string>();

const isScenario = (name: string | null): name is MockScenario =>
  name === 'empty' || name === 'limit' || name === 'failure';

export function setMockScenario(name: string | null) {
  scenario = isScenario(name) ? name : 'data';
  failed.clear();
}

export function mockScenario() {
  return scenario;
}

/** True for the first request of an operation in the failure scenario, so a retry works. */
export function failsNow(operation: string) {
  if (scenario !== 'failure' || failed.has(operation)) {
    return false;
  }
  failed.add(operation);
  return true;
}
