import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';
import { setMockScenario } from './mockScenario';

// Read once: the app changes the address without a reload.
setMockScenario(new URLSearchParams(location.search).get('mock'));

export const worker = setupWorker(...handlers);
