import js from '@eslint/js';
import globals from 'globals';

export default [
    js.configs.recommended,
    {
        files: ['**/*.js'],
        languageOptions: {
            ecmaVersion: 'latest',
            sourceType: 'module',
            globals: {
                ...globals.es2024,
                global: 'readonly',
                console: 'readonly',
            },
        },
        rules: {
            'indent': ['error', 4, { SwitchCase: 1 }],
            'quotes': ['error', 'single', { avoidEscape: true, allowTemplateLiterals: true }],
            'semi': ['error', 'always'],
            'no-empty': ['error', { allowEmptyCatch: false }],
            'no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrors: 'none' }],
            'curly': ['error', 'multi-or-nest', 'consistent'],
            'nonblock-statement-body-position': ['error', 'below'],
            'key-spacing': ['error', { beforeColon: false, afterColon: true, mode: 'strict' }],
            'no-multi-spaces': 'error',
        },
    },
    {
        files: ['components/__tests__/**/*.js', 'eslint.config.js', 'vitest.config.js'],
        languageOptions: { globals: { ...globals.node } },
    },
    { ignores: ['node_modules/', '.gitnexus/'] },
];
