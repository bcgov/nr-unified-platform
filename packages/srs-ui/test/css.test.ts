import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

// Guard rails for the hand-written CSS (ADR 0006, "Rules for the CSS").
const require = createRequire(resolve(__dirname, 'css.test.ts'));
const cssDir = resolve(__dirname, '../src/css');
const files = readdirSync(cssDir).filter((f) => f.endsWith('.css'));
const read = (f: string) =>
  readFileSync(resolve(cssDir, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const css = Object.fromEntries(files.map((f) => [f, read(f)]));

const tokensCss = readFileSync(require.resolve('@bcgov/design-tokens/css/variables.css'), 'utf8');
const tokens = new Map(
  Array.from(tokensCss.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g), (m) => [m[1], m[2].trim()]),
);
// Role names defined by theme.css (--primary, ...), and private per-component ones (--_bg).
const roles = new Set(Array.from(css['theme.css'].matchAll(/^\s*(--[\w-]+)\s*:/gm), (m) => m[1]));
const normalize = (value: string) => value.replace(/\s+/g, '').toLowerCase();

// var(--name, fallback), allowing one level of parentheses inside the fallback.
const VAR = /var\(\s*(--[\w-]+)\s*(?:,\s*((?:[^()]|\([^()]*\))*))?\)/g;
const uses = files.flatMap((file) =>
  Array.from(css[file].matchAll(VAR), (m) => ({ file, name: m[1], fallback: m[2]?.trim() })),
);
const NOT_BCDS = ":where(:not([class*='bcds-'], [class*='bcds-'] *))";
const componentFiles = files.filter((f) => !['index.css', 'theme.css'].includes(f));
const selectorsOf = (file: string) =>
  Array.from(css[file].matchAll(/([^{}]+)\{/g), (m) => m[1].trim())
    .filter((s) => !s.startsWith('@'))
    .flatMap((s) =>
      s
        .split(/,(?![^(]*\))/)
        .map((part) => part.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim()),
    );
const unique = <T>(list: T[], key: (t: T) => string) => [
  ...new Map(list.map((t) => [key(t), t])).values(),
];

describe('srs-ui CSS', () => {
  it('has the expected files, all imported by index.css', () => {
    const imported = Array.from(
      css['index.css'].matchAll(/@import '\.\/([\w-]+\.css)'/g),
      (m) => m[1],
    );
    expect(imported.sort()).toEqual(files.filter((f) => f !== 'index.css').sort());
  });

  describe('variables', () => {
    const tokenUses = unique(
      uses.filter((u) => !u.name.startsWith('--_') && !roles.has(u.name)),
      (u) => `${u.name}|${u.fallback ?? ''}`,
    );

    it('reads many BC tokens', () => {
      expect(tokenUses.length).toBeGreaterThan(40);
    });

    it.each(tokenUses.map((u) => [u.name, u] as const))(
      '%s exists in @bcgov/design-tokens',
      (_, u) => {
        expect(tokens.has(u.name)).toBe(true);
      },
    );

    it.each(tokenUses.filter((u) => u.fallback).map((u) => [u.name, u] as const))(
      '%s fallback matches the token value',
      (_, u) => {
        expect(normalize(u.fallback ?? '')).toBe(normalize(tokens.get(u.name) ?? ''));
      },
    );

    it('every role name a component reads is defined in theme.css', () => {
      const undefinedRoles = uses
        .filter((u) => !u.name.startsWith('--_') && !tokens.has(u.name) && !roles.has(u.name))
        .map((u) => `${u.file}: ${u.name}`);
      expect(undefinedRoles).toEqual([]);
    });

    it('every private --_ variable a component reads is set in the same file', () => {
      const missing = uses
        .filter((u) => u.name.startsWith('--_'))
        .filter((u) => !new RegExp(`${u.name}\\s*:`).test(css[u.file]))
        .map((u) => `${u.file}: ${u.name}`);
      expect(missing).toEqual([]);
    });

    it('theme.css only maps BC tokens: each role is one token with its fallback', () => {
      const declarations = Array.from(css['theme.css'].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g));
      const notTokens = declarations
        .filter(([, name]) => name !== '--font-sans')
        .filter(([, , value]) => !/^var\(--[\w-]+,[^;]+\)$/.test(value.trim()))
        .map(([, name]) => name);
      expect(notTokens).toEqual([]);
    });
  });

  it.each(files)('%s: no hard-coded colours outside var() fallbacks', (file) => {
    let stripped = css[file];
    // Remove var(...) calls, innermost first, so their fallbacks don't count.
    for (let i = 0; i < 3; i++) stripped = stripped.replace(/var\((?:[^()]|\([^()]*\))*\)/g, '');
    expect(stripped.match(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/gi) ?? []).toEqual([]);
  });

  it.each(files)('%s: no !important and no cascade layers', (file) => {
    expect(css[file]).not.toMatch(/!important/);
    expect(css[file]).not.toMatch(/@layer/);
  });

  it.each(files.filter((f) => f !== 'index.css'))(
    '%s: every selector is scoped to .srs-ui with zero-specificity :where()',
    (file) => {
      const allowed = file === 'theme.css' ? /^\.srs-ui$/ : /^:where\(\.srs-ui\)(\s|$)/;
      expect(selectorsOf(file).filter((s) => !allowed.test(s))).toEqual([]);
    },
  );

  it.each(componentFiles)('%s: every selector skips BC Design System components', (file) => {
    const missing = selectorsOf(file)
      .filter((s) => s !== ':where(.srs-ui)')
      .filter((s) => !s.replace(/::[\w-]+$/, '').endsWith(NOT_BCDS));
    expect(missing).toEqual([]);
  });

  // The text check above can't tell whether the guard works; matches() can (jsdom implements
  // :where, :is and complex :not).
  describe('BC DS guard in the browser engine', () => {
    const root = document.createElement('div');
    root.className = 'srs-ui';
    root.innerHTML = `
      <button id="ours" type="button">Save</button>
      <button id="bcds" type="button" class="bcds-react-aria-Button primary">BC DS</button>
      <div class="bcds-react-aria-DatePicker"><div><button id="inside" type="button">Open</button></div></div>
      <a id="link" href="#">Link</a>
      <a id="bcds-link" href="#" class="react-aria-Link bcds-react-aria-Link">BC DS link</a>`;
    beforeAll(() => document.body.append(root));
    afterAll(() => root.remove());
    const el = (id: string) => root.querySelector(`#${id}`) as Element;
    const rules = componentFiles
      .flatMap((file) => selectorsOf(file).map((selector) => ({ file, selector })))
      .filter(({ selector }) =>
        /\b(button|a)(?=[\s:[]|$)/.test(selector.replace(/^:where\(\.srs-ui\)\s*/, '')),
      )
      .filter(
        ({ selector }) => !/::|:hover|:active|:disabled|:focus|th |\[data-|\[aria-/.test(selector),
      );

    it('finds the plain button and link rules', () => {
      expect(rules.length).toBeGreaterThanOrEqual(2);
    });

    it.each(rules.map((r) => [`${r.file}: ${r.selector.slice(16, 60)}`, r] as const))(
      '%s matches our element but not BC DS',
      (_, { selector }) => {
        const target = /\ba(?=[\s:[]|$)/.test(selector.replace(/^:where\(\.srs-ui\)\s*/, ''))
          ? 'link'
          : 'ours';
        expect(el(target).matches(selector)).toBe(true);
        expect(el(target === 'link' ? 'bcds-link' : 'bcds').matches(selector)).toBe(false);
        expect(el('inside').matches(selector)).toBe(false);
      },
    );
  });
});
