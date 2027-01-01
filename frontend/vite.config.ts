/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import viteTsconfigPaths from 'vite-tsconfig-paths'

// https://vite.dev/config/
export default defineConfig({
	plugins: [react(), viteTsconfigPaths()],
	server: {
		proxy: {
			'/v1': {
				target: 'http://localhost:8081',
				changeOrigin: true,
			},
		},
	},
	test: {
		globals: true,
		environment: 'jsdom',
		setupFiles: './src/testing/setup-tests.ts',
		css: false,
		coverage: {
			provider: 'v8',
			reporter: ['text', 'html', 'lcov'],
			include: ['src/**/*.{ts,tsx}'],
			exclude: [
				'src/main.tsx',
				'src/api/generated/**',
				'tests/**',
				'**/*.d.ts',
			],
		},
	},
})
