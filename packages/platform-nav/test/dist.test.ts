import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Guards the CRA 5 constraint (ADR 0001): the published bundles must not
// use `import.meta`, and must not pull React into the bundle.
const dist = resolve(__dirname, '../dist');
const hasDist = existsSync(resolve(dist, 'index.js'));

if (!hasDist && process.env.CI) {
  throw new Error('dist/ is missing: run `npm run build` before `npm test` in CI.');
}

describe.skipIf(!hasDist)('dist bundles', () => {
  const files = ['index.js', 'index.cjs', 'index.d.ts', 'style.css'];

  it.each(files)('%s exists', (file) => {
    expect(existsSync(resolve(dist, file))).toBe(true);
  });

  it.each(['index.js', 'index.cjs'])('%s does not use import.meta', (file) => {
    expect(readFileSync(resolve(dist, file), 'utf8')).not.toMatch(/import\.meta/);
  });

  it.each(['index.js', 'index.cjs'])('%s keeps react external', (file) => {
    const code = readFileSync(resolve(dist, file), 'utf8');
    expect(code).toMatch(/["']react\/jsx-runtime["']/);
    expect(code).not.toMatch(/__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED/);
  });

  it('index.js uses no syntax newer than ES2019', () => {
    const code = readFileSync(resolve(dist, 'index.js'), 'utf8');
    expect(code).not.toMatch(/\?\?|\?\.[a-zA-Z_$[(]/);
  });
});
