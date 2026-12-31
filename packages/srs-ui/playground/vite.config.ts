import { defineConfig } from 'vite';

// Dev-only playground for design review. Not part of the published package.
export default defineConfig({
  root: import.meta.dirname,
  server: { port: 5181 },
});
