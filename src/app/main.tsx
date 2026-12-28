import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/shared/styles/fonts';
import '@/shared/styles/theme.css';
import '@/shared/styles/base.css';

const root = document.getElementById('root');
if (!root) {
  throw new Error('index.html has no #root element');
}

createRoot(root).render(
  <StrictMode>
    <p>AI Tutor</p>
  </StrictMode>,
);
