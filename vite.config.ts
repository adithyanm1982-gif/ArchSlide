import react from '@vitejs/plugin-react';
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  build: {
    // Mermaid lazy-loads each diagram type; its core chunk is legitimately large.
    chunkSizeWarningLimit: 1600,
  },
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:8787',
    },
  },
  test: {
    // e2e/ belongs to Playwright.
    exclude: [...configDefaults.exclude, 'e2e/**'],
  },
});
