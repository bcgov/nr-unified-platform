import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'storybook-static'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: { ...globals.browser, ...globals.node },
    },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // CRA 5 consumers can't handle import.meta in library code.
      'no-restricted-syntax': [
        'error',
        {
          selector: 'MetaProperty[meta.name="import"]',
          message: 'Do not use import.meta in library code: CRA 5 consumers cannot compile it.',
        },
      ],
    },
  },
  {
    files: ['vite.config.ts', 'vitest.config.ts', 'playground/**', 'test/**'],
    rules: { 'no-restricted-syntax': 'off' },
  },
);
