import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dts from 'vite-plugin-dts';

// Library build of the JS: the custom elements (index) and the React components (react).
// The CSS is not bundled: scripts/copy-static.mjs copies src/css to dist/css as-is, so CRA 5 and
// Vite consume the same files (ADR 0005).
// Output must stay consumable by CRA 5: ES2019 syntax, no `import.meta` at runtime, React kept
// external.
export default defineConfig({
  plugins: [react(), dts({ tsconfigPath: './tsconfig.build.json', bundleTypes: true })],
  build: {
    target: 'es2019',
    sourcemap: true,
    lib: {
      entry: {
        index: resolve(import.meta.dirname, 'src/index.ts'),
        react: resolve(import.meta.dirname, 'src/react/index.ts'),
      },
      formats: ['es', 'cjs'],
      fileName: (format, name) => `${name}.${format === 'es' ? 'js' : 'cjs'}`,
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime'],
    },
  },
});
