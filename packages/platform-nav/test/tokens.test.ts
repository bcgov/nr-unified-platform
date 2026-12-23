import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

// Every design-token variable the stylesheet reads must exist in @bcgov/design-tokens, and
// its fallback (used when an app does not load the tokens) must equal the token's value.
const require = createRequire(resolve(__dirname, 'tokens.test.ts'));
const tokensCss = readFileSync(require.resolve('@bcgov/design-tokens/css/variables.css'), 'utf8');
const ownCss = readFileSync(resolve(__dirname, '../src/PlatformHeader/PlatformHeader.css'), 'utf8');

const tokens = new Map(
  Array.from(tokensCss.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g), (m) => [m[1], m[2].trim()]),
);
const normalize = (value: string) => value.replace(/\s+/g, '').toLowerCase();

// var(--name, fallback), allowing one level of parentheses inside the fallback.
const allUses = Array.from(
  ownCss.matchAll(/var\(\s*(--(?!srs-pnav)[\w-]+)\s*(?:,\s*((?:[^()]|\([^()]*\))*))?\)/g),
  (m) => ({ name: m[1], fallback: m[2]?.trim() }),
);
const uses = [
  ...new Map(allUses.map((use) => [`${use.name}|${use.fallback ?? ''}`, use])).values(),
];

describe('design tokens', () => {
  it('finds the token variables in the stylesheet', () => {
    expect(uses.length).toBeGreaterThan(20);
  });

  it.each(uses.map((use) => [use.name, use] as const))(
    '%s exists in @bcgov/design-tokens',
    (_, use) => {
      expect(tokens.has(use.name)).toBe(true);
    },
  );

  it.each(uses.filter((use) => use.fallback).map((use) => [use.name, use] as const))(
    '%s fallback matches the token value',
    (_, use) => {
      expect(normalize(use.fallback ?? '')).toBe(normalize(tokens.get(use.name) ?? ''));
    },
  );
});
