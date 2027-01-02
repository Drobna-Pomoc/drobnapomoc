import js from '@eslint/js';
import globals from 'globals';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import importX from 'eslint-plugin-import-x';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';
import { defineConfig, globalIgnores } from 'eslint/config';

const FEATURES = [
	'access-links',
	'assignments',
	'auth',
	'caregivers',
	'complaints',
	'consents',
	'consultant',
	'contractors',
	'offers',
	'service-requests',
];

export default defineConfig([
	globalIgnores(['dist', 'coverage', 'test-results', 'public', 'src/api/generated']),
	{
		files: ['**/*.{ts,tsx}'],
		extends: [
			js.configs.recommended,
			tseslint.configs.recommended,
			reactHooks.configs.flat.recommended,
			reactRefresh.configs.vite,
		],
		plugins: {
			'import-x': importX,
		},
		languageOptions: {
			globals: globals.browser,
		},
		settings: {
			'import-x/resolver-next': [
				createTypeScriptImportResolver({
					alwaysTryTypes: true,
					project: './tsconfig.app.json',
				}),
			],
		},
		rules: {
			'import-x/no-cycle': ['error', { ignoreExternal: true }],
			'import-x/no-restricted-paths': [
				'error',
				{
					zones: [
						// 1. Disallow cross-feature imports (every feature is self-contained)
						...FEATURES.map((feature) => ({
							target: `./src/features/${feature}`,
							from: './src/features',
							except: [`./${feature}`],
							message: `Cross-feature import into "${feature}" is forbidden. Compose features in src/app/routes/ or extract truly shared code to src/lib/ or src/components/.`,
						})),
						// 2. Enforce unidirectional architecture: shared -> features -> app
						{
							target: './src/features',
							from: './src/app',
							message: 'Features cannot import from src/app.',
						},
						{
							target: [
								'./src/components',
								'./src/config',
								'./src/lib',
								'./src/stores',
								'./src/testing',
								'./src/types',
								'./src/utils',
							],
							from: ['./src/features', './src/app'],
							message:
								'Shared modules (components, config, lib, stores, testing, types, utils) cannot import from src/features or src/app.',
						},
						// 3. Prevent src/lib from depending on src/components (keep lib UI-agnostic)
						{
							target: ['./src/lib', './src/stores', './src/config', './src/utils'],
							from: './src/components',
							message:
								'Core infrastructure modules (lib, stores, config, utils) cannot import from src/components.',
						},
					],
				},
			],
		},
	},
	{
		files: ['src/lib/**/*.{ts,tsx}', 'src/testing/**/*.{ts,tsx}', 'src/app/router.tsx'],
		rules: {
			'react-refresh/only-export-components': 'off',
		},
	},
]);
