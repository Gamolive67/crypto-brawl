import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 2000, target: 'es2020' },
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
});
