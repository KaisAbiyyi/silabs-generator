import { defineConfig } from '@playwright/test';
import path from 'node:path';

const briefRoot = path.join(process.cwd(), '.e2e-briefs');
const dataRoot = path.join(process.cwd(), '.e2e-data');

export default defineConfig({
	testDir: './tests',
	fullyParallel: false,
	workers: 1,
	timeout: 90_000,
	use: { baseURL: 'http://127.0.0.1:5176' },
	webServer: {
		command: 'bun run dev',
		url: 'http://127.0.0.1:5176',
		reuseExistingServer: false,
		timeout: 120_000,
		env: {
			SILABS_BRIEF_ROOT: briefRoot,
			SILABS_DATA_ROOT: dataRoot,
			SILABS_OFFLINE_FIXTURES: '1',
			SILABS_FAKE_AGENT: '1',
			SIBAMBO_ALLOW_ANY_DRIVE: process.env.SIBAMBO_ALLOW_ANY_DRIVE ?? ''
		}
	}
});
