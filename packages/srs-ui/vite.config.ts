import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';

// Library build of the JS (custom elements). The CSS is not bundled: scripts/copy-static.mjs
// copies src/css to dist/css as-is, so CRA 5 and Vite consume the same files (ADR 0005).
// Output must stay consumable by CRA 5: ES2019 syntax, no `import.meta` at runtime.
export default defineConfig({
  plugins: [dts({ tsconfigPath: './tsconfig.build.json', bundleTypes: true })],
  build: {
    target: 'es2019',
    sourcemap: true,
    lib: {
      entry: resolve(import.meta.dirname, 'src/index.ts'),
      formats: ['es', 'cjs'],
      fileName: (format) => (format === 'es' ? 'index.js' : 'index.cjs'),
    },
  },
});
