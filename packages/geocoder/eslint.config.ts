import pluginRouter from '@tanstack/eslint-plugin-router';
import { createBaseConfig } from 'dev-config/eslint';
import { defineConfig, globalIgnores } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

export default defineConfig([
    globalIgnores(['coverage']),
    createBaseConfig(new URL('.', import.meta.url).pathname),
    { languageOptions: { globals: { ...globals.browser, ...globals.node } } },
    {
        files: ['**/*.{ts,tsx}'],
        extends: [reactHooks.configs.flat.recommended],
    },
    {
        // TanStack Router picks these names (e.g. __root.tsx, routeTree.gen.ts)
        files: [
            'playground/web/src/app/routes/**',
            'playground/web/src/app/routeTree.gen.ts',
        ],
        rules: {
            'check-file/filename-naming-convention': 'off',
            'check-file/folder-naming-convention': 'off',
        },
    },
    ...pluginRouter.configs['flat/recommended'],
]);
