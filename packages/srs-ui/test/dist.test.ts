import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

// Checks the build output. Run after `npm run build`.
const root = resolve(__dirname, '..');
const dist = resolve(root, 'dist');
const built = existsSync(resolve(dist, 'index.js'));

describe.skipIf(!built)('dist', () => {
  it('ships every CSS file unchanged', () => {
    for (const file of readdirSync(resolve(root, 'src/css'))) {
      expect(readFileSync(resolve(dist, 'css', file), 'utf8')).toBe(
        readFileSync(resolve(root, 'src/css', file), 'utf8'),
      );
    }
  });

  it('ships the JSX types and the bundled declarations', () => {
    expect(existsSync(resolve(dist, 'jsx.d.ts'))).toBe(true);
    expect(readFileSync(resolve(dist, 'index.d.ts'), 'utf8')).toMatch(/class SrsTabs/);
  });

  it.each(['index.js', 'index.cjs'])('%s has no import.meta (CRA 5)', (file) => {
    expect(readFileSync(resolve(dist, file), 'utf8')).not.toMatch(/import\.meta/);
  });

  it('the CommonJS build loads and exports the API', () => {
    const require = createRequire(resolve(dist, 'index.cjs'));
    const mod = require('./index.cjs');
    expect(typeof mod.defineSrsUi).toBe('function');
    expect(typeof mod.SrsTabs).toBe('function');
  });
});
