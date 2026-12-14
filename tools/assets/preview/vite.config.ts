import { defineConfig } from 'vite';
export default defineConfig({ publicDir: '../../../assets/processed', build: { outDir: '../../../.cache/preview_dist', emptyOutDir: true } });
