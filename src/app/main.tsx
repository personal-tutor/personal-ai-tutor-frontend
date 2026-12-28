import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/shared/styles/fonts';
import '@/shared/styles/theme.css';
import '@/shared/styles/base.css';
import { App } from './App';

const root = document.getElementById('root');
if (!root) {
  throw new Error('index.html has no #root element');
}

// `pnpm dev:mock` answers API calls in the browser. The production build drops this block.
if (import.meta.env.MODE === 'mock') {
  const { worker } = await import('@/mocks/browser');
  await worker.start({ onUnhandledFrame: 'bypass' });
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
