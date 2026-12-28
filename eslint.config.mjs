// Lint rules for Infinite Arcana. `npx eslint . --fix` repairs layout.
import js from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import globals from 'globals';

// The game's logic must not reach for the screen, a clock or chance: replays,
// the bot and the tests all depend on the same input giving the same result.
const pureLogic = {
  files: ['js/core/**/*.js', 'js/economy/**/*.js', 'js/levels/**/*.js', 'js/config.js'],
  languageOptions: { globals: {} },
  rules: {
    'no-restricted-properties': ['error',
      { object: 'Math', property: 'random', message: 'Use the seeded rng.' },
      { object: 'Date', property: 'now', message: 'Pass the time in.' }],
    'no-restricted-globals': ['error', 'Date'],
    'no-restricted-imports': ['error', { patterns: ['*/view/*', '*/screens/*', '*/services/*'] }],
  },
};

export default [
  { ignores: ['node_modules/', '.claude/'] },
  js.configs.recommended,
  {
    plugins: { '@stylistic': stylistic },
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    rules: {
      'no-unused-vars': 'error',
      'prefer-const': 'error',
      '@stylistic/indent': ['error', 2, { SwitchCase: 1, flatTernaryExpressions: true }],
      '@stylistic/quotes': ['error', 'single', { avoidEscape: true, allowTemplateLiterals: 'always' }],
      '@stylistic/semi': ['error', 'always'],
      '@stylistic/no-trailing-spaces': 'error',
      '@stylistic/eol-last': 'error',
      '@stylistic/no-tabs': 'error',
    },
  },
  { files: ['js/view/**', 'js/screens/**', 'js/services/**', 'js/main.js'], languageOptions: { globals: globals.browser } },
  { files: ['sw.js', 'offlineFiles.js'], languageOptions: { globals: globals.serviceworker } },
  { files: ['tools/**', 'tests/**'], languageOptions: { globals: globals.node } },
  { files: ['tests/browser/**'], languageOptions: { globals: globals.browser } },
  pureLogic,
];
