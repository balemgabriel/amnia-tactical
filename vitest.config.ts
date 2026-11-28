import path from 'node:path';
import { defineConfig } from 'vitest/config';

/** As regras são módulos puros; basta resolver o alias usado pelo Next. */
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
