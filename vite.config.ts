import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { configDefaults, defineConfig } from 'vitest/config';

const apiUrl = process.env.API_URL ?? 'http://localhost:3000';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  // The mock service worker must not get into the production build.
  // Lightning CSS handles the CSS, because it supports @custom-media (experimental in Vite).
  css: { transformer: 'lightningcss', lightningcss: { drafts: { customMedia: true } } },
  publicDir: mode === 'mock' ? 'mock-public' : 'public',
  server: {
    proxy: { '/graphql': apiUrl },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
    // Playwright runs these, see playwright.config.ts.
    exclude: [...configDefaults.exclude, 'e2e/**'],
  },
}));
