import { defineConfig } from 'orval';

export default defineConfig({
    assignments: {
		input: {
			target: '../api/assignments.yaml',
			parserOptions: {
				externalRefs: {
					allow: ['*'],
				},
			},
		},
		output: {
			mode: 'split',
			target: './src/api/generated/assignments.ts',
			schemas: './src/api/generated/assignments-model',
			client: 'fetch',
			baseUrl: '/v1',
			mock: false,
		},
	},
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
	caregivers: {
		input: {
			target: '../api/caregivers.yaml',
			parserOptions: {
				externalRefs: {
					allow: ['*'],
				},
			},
		},
		output: {
			mode: 'split',
			target: './src/api/generated/caregivers.ts',
			schemas: './src/api/generated/caregivers-model',
			client: 'fetch',
			baseUrl: '/v1',
			mock: false,
		},
	},
	complaints: {
		input: {
			target: '../api/complaints.yaml',
			parserOptions: {
				externalRefs: {
					allow: ['*'],
				},
			},
		},
		output: {
			mode: 'split',
			target: './src/api/generated/complaints.ts',
			schemas: './src/api/generated/complaints-model',
			client: 'fetch',
			baseUrl: '/v1',
			mock: false,
		},
	},
	consents: {
		input: {
			target: '../api/consents.yaml',
			parserOptions: {
				externalRefs: {
					allow: ['*'],
				},
			},
		},
		output: {
			mode: 'split',
			target: './src/api/generated/consents.ts',
			schemas: './src/api/generated/consents-model',
			client: 'fetch',
			baseUrl: '/v1',
			mock: false,
		},
	},
    contractors: {
		input: {
			target: '../api/contractors.yaml',
			parserOptions: {
				externalRefs: {
					allow: ['*'],
				},
			},
		},
		output: {
			mode: 'split',
			target: './src/api/generated/contractors.ts',
			schemas: './src/api/generated/contractors-model',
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
	links: {
		input: {
			target: '../api/links.yaml',
			parserOptions: {
				externalRefs: {
					allow: ['*'],
				},
			},
		},
		output: {
			mode: 'split',
			target: './src/api/generated/links.ts',
			schemas: './src/api/generated/links-model',
			client: 'fetch',
			baseUrl: '/v1',
			mock: false,
		},
	},
    offers: {
		input: {
			target: '../api/offers.yaml',
			parserOptions: {
				externalRefs: {
					allow: ['*'],
				},
			},
		},
		output: {
			mode: 'split',
			target: './src/api/generated/offers.ts',
			schemas: './src/api/generated/offers-model',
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
