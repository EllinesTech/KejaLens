import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    // tests/ holds Playwright browser specs (run via `playwright test`);
    // exclude them so `vitest run` only executes the unit/component suites.
    exclude: ['**/node_modules/**', '**/dist/**', 'tests/**'],
  },
});
