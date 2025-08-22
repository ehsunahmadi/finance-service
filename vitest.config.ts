// vitest.config.ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		globals: true, // This allows us to use `describe`, `it`, `expect` without importing them
		environment: 'node',
	},
});
