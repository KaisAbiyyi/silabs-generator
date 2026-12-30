import { defineConfig } from '@playwright/test';
import path from 'node:path';

const briefRoot = path.join(process.cwd(), '.e2e-briefs');
const dataRoot = path.join(process.cwd(), '.e2e-data');
const origin = `http://127.0.0.1:${Number(process.env.SILABS_PORT) || 5176}`;
// SILABS_E2E_BUILD=1 runs the same tests against the production build.
const command = process.env.SILABS_E2E_BUILD === '1' ? 'bun run build && bun run start' : 'bun run dev';

export default defineConfig({
	testDir: './tests',
	fullyParallel: false,
	workers: 1,
	timeout: 90_000,
	use: { baseURL: origin },
	webServer: {
		command,
		url: origin,
		reuseExistingServer: false,
		timeout: 300_000,
		env: {
			SILABS_BRIEF_ROOT: briefRoot,
			SILABS_DATA_ROOT: dataRoot,
			SILABS_PLAYGROUND: path.join(dataRoot, 'playground'),
			SILABS_OFFLINE_FIXTURES: '1',
			SILABS_FAKE_AGENT: '1'
		}
	}
});
