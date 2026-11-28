import { defineConfig } from 'orval';

export default defineConfig({
	auth: {
		input: {
			target: '../api/auth.yaml',
			parserOptions: {
				externalRefs: {
					allow: ['*'],
				},
			},
		},
		output: {
			mode: 'split',
			target: './src/api/generated/auth.ts',
			schemas: './src/api/generated/model',
			client: 'fetch',
			baseUrl: '/v1',
			mock: false,
		},
	},
	dictionaries: {
		input: {
			target: '../api/dictionaries.yaml',
			parserOptions: {
				externalRefs: {
					allow: ['*'],
				},
			},
		},
		output: {
			mode: 'split',
			target: './src/api/generated/dictionaries.ts',
			schemas: './src/api/generated/dictionaries-model',
			client: 'fetch',
			baseUrl: '/v1',
			mock: false,
		},
	},
	serviceRequests: {
		input: {
			target: '../api/service-requests.yaml',
			parserOptions: {
				externalRefs: {
					allow: ['*'],
				},
			},
		},
		output: {
			mode: 'split',
			target: './src/api/generated/service-requests.ts',
			schemas: './src/api/generated/service-requests-model',
			client: 'fetch',
			baseUrl: '/v1',
			mock: false,
		},
	},
});
