// Copies the hand-written CSS and the JSX types into dist/ unchanged (no bundling, no PostCSS).
import { cpSync, copyFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
mkdirSync(resolve(root, 'dist'), { recursive: true });
cpSync(resolve(root, 'src/css'), resolve(root, 'dist/css'), { recursive: true });
copyFileSync(resolve(root, 'src/jsx.d.ts'), resolve(root, 'dist/jsx.d.ts'));
