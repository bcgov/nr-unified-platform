import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev-only playground for design review. Not part of the published package.
export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
  server: { port: 5180 },
});
