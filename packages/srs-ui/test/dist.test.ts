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

  it('ships the React entry with React kept external and no custom-element side effects', () => {
    const esm = readFileSync(resolve(dist, 'react.js'), 'utf8');
    const imports = Array.from(esm.matchAll(/from ['"]([^'"]+)['"]/g), (m) => m[1]).sort();
    expect(imports).toEqual(['react', 'react/jsx-runtime']);
    expect(esm).not.toMatch(/customElements/);
    expect(readFileSync(resolve(dist, 'react.d.ts'), 'utf8')).toMatch(/TabsRoot/);
  });

  it.each(['index.js', 'index.cjs', 'react.js', 'react.cjs'])(
    '%s has no import.meta (CRA 5)',
    (file) => {
      expect(readFileSync(resolve(dist, file), 'utf8')).not.toMatch(/import\.meta/);
    },
  );

  it('the CommonJS build loads and exports the API', () => {
    const require = createRequire(resolve(dist, 'index.cjs'));
    const mod = require('./index.cjs');
    expect(typeof mod.defineSrsUi).toBe('function');
    expect(typeof mod.SrsTabs).toBe('function');
    const reactMod = require('./react.cjs');
    expect(Object.keys(reactMod.Tabs)).toEqual(['Root', 'List', 'Trigger', 'Content']);
  });
});
