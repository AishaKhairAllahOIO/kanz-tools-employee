import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

/**
 * Layer boundary enforcement — EMP-0.
 * Dependency direction: app -> features -> shared.
 * See docs/EMPLOYER-FRONTEND-ARCHITECTURE.md section 7.
 */
const FEATURE_INTERNALS = {
  group: ['@/features/*/*'],
  message:
    'Import a feature only through its public API: "@/features/<name>". Deep imports into feature internals are forbidden.',
}

const APP_LAYER = {
  group: ['@/app', '@/app/*', '@/app/*/**'],
  message: 'Nothing may import from the "app" layer. Dependency direction is app -> features -> shared.',
}

const FEATURES_LAYER = {
  group: ['@/features', '@/features/*', '@/features/*/**'],
  message: '"shared" must stay product-agnostic and must never import from "features".',
}

const RELATIVE_LAYER_ESCAPE = {
  group: ['../../app/**', '../../features/**', '../../../**'],
  message: 'Do not climb out of a layer with relative imports. Use the "@/" alias across layers.',
}

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    files: ['src/app/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [FEATURE_INTERNALS] }],
    },
  },
  {
    files: ['src/features/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [APP_LAYER, FEATURE_INTERNALS, RELATIVE_LAYER_ESCAPE] },
      ],
    },
  },
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [APP_LAYER, FEATURES_LAYER, RELATIVE_LAYER_ESCAPE] },
      ],
    },
  },
])
