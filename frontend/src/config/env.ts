import * as z from 'zod';

const createEnv = () => {
	const EnvSchema = z.object({
		API_URL: z.string().default('/v1'),
		APP_URL: z.string().optional().default('http://localhost:5173'),
		SUPPORT_PHONE: z.string().optional().default('22 112 17 17'),
	});

	const envVars = Object.entries(import.meta.env).reduce<Record<string, string>>(
		(acc, [key, value]) => {
			if (key.startsWith('VITE_APP_')) {
				acc[key.replace('VITE_APP_', '')] = String(value);
			}
			return acc;
		},
		{}
	);

	const parsedEnv = EnvSchema.safeParse(envVars);

	if (!parsedEnv.success) {
		throw new Error(
			`Invalid env provided. The following variables are missing or invalid:\n${parsedEnv.error.issues
				.map((issue) => `- ${issue.path.join('.')}: ${issue.message}`)
				.join('\n')}`
		);
	}

	return {
		...parsedEnv.data,
		IS_DEV: import.meta.env.DEV,
		IS_TEST: import.meta.env.MODE === 'test',
	};
};

export const env = createEnv();
