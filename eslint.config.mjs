import path from 'node:path';
import { fileURLToPath } from 'node:url';
import js from '@eslint/js';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import globals from 'globals';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const typeCheckedRules = tsPlugin.configs['flat/recommended-type-checked'];
const projectFiles = ['src/**/*.{ts,tsx,js,jsx}'];

export default [
  {
    files: projectFiles,
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        project: path.join(__dirname, 'tsconfig.json'),
        tsconfigRootDir: __dirname,
      },
      globals: {
        ...globals.browser,
        ...globals.es2021,
        ...globals.node,
        React: 'readonly',
        R2Bucket: 'readonly',
        D1Database: 'readonly',
      },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
    },
    rules: {
      ...js.configs.recommended.rules,
      ...typeCheckedRules.rules,
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-redeclare': 'off',
    },
  },
  {
    ignores: [
      '.next/**',
      '.wrangler/**',
      'node_modules/**',
      'out/**',
      'build/**',
      'scripts/**',
      'activation_code_system/**',
      'public/**',
      'migrations/**',
      'postcss.config.mjs',
      'next-env.d.ts',
    ],
  },
];
