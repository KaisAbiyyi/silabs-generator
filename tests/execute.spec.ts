import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

import { BRIEF_ROOT, gotoReady } from './helpers';
import { walkPersonaToSummary } from './persona-flow';

const launchFolder = path.join(BRIEF_ROOT, '.launch');
const fixtureFile = path.join(launchFolder, 'fake-status.json');
const spawnFile = path.join(launchFolder, 'fake-spawn.json');
const playground = path.join(process.cwd(), '.e2e-data', 'playground');

function useFixture(name: 'ready' | 'not-ready') {
	fs.copyFileSync(new URL('../fixtures/agent/' + name + '.json', import.meta.url), fixtureFile);
}

test.beforeEach(() => {
	fs.mkdirSync(launchFolder, { recursive: true });
	fs.rmSync(spawnFile, { force: true });
});

test.afterEach(() => { fs.rmSync(fixtureFile, { force: true }); });

async function startWith(page: Page, label: 'Claude Code' | 'Antigravity') {
	await page.getByRole('button', { name: 'Mulai desain', exact: true }).click();
	await page.getByRole('menuitem', { name: label, exact: true }).click();
}

for (const { label, script, registration } of [
	{ label: 'Claude Code', script: 'run-claude-', registration: ['.mcp.json'] },
	{ label: 'Antigravity', script: 'run-antigravity-', registration: ['.agents', 'mcp_config.json'] }
] as const) test('P2 ready: choosing ' + label + ' opens Studio, which starts it exactly once', async ({ page }) => {
	useFixture('ready');
	const id = await walkPersonaToSummary(page);

	// Read the brief folder while the launch request is held, i.e. before the server can spawn.
	let atLaunch: { activeId: string; narrative: string; page: string; connection: string | null } | undefined;
	let launches = 0;
	await page.route('**/api/agent/launch', async (route) => {
		launches++;
		const activeId = JSON.parse(fs.readFileSync(path.join(BRIEF_ROOT, 'active.json'), 'utf8')).briefId;
		const file = path.join(BRIEF_ROOT, activeId, 'design-brief.md');
		atLaunch = {
			activeId, narrative: fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '',
			page: page.url(), connection: await page.getByTestId('connection').getAttribute('data-state')
		};
		await route.continue();
	});

	await startWith(page, label);
	// Studio is open and connected, and ?launch is gone, before the agent is started.
	await expect(page.getByTestId('launch-notice')).toContainText(label + ' dibuka di jendela terminal baru.');
	await expect(page).toHaveURL('/studio?brief=' + id);
	await page.screenshot({ path: 'test-results/studio-empty-desktop.png' });
	await page.setViewportSize({ width: 375, height: 740 });
	await page.screenshot({ path: 'test-results/studio-empty-375.png' });
	await page.setViewportSize({ width: 1280, height: 720 });
	expect(atLaunch?.activeId).toBe(id);
	expect(atLaunch?.narrative.startsWith('# Brief desain')).toBe(true);
	expect(atLaunch?.page.endsWith('/studio?brief=' + id)).toBe(true);
	expect(atLaunch?.connection).toBe('connected');
	const spawn = JSON.parse(fs.readFileSync(spawnFile, 'utf8'));
	expect(spawn.file).toBe('cmd.exe');
	expect(spawn.args).toEqual(['/k', path.join(launchFolder, script + id + '.cmd')]);
	expect(spawn.options.cwd).toBe(playground);
	expect(JSON.parse(fs.readFileSync(path.join(playground, ...registration), 'utf8')).mcpServers.silabs.args[0]).toContain('silabs-mcp.mjs');

	// A reload, and a second tab taking over and giving the connection back, start nothing more.
	fs.rmSync(spawnFile);
	await page.reload();
	await expect(page.getByTestId('connection')).toHaveAttribute('data-state', 'connected');
	const other = await page.context().newPage();
	await other.goto('/studio?brief=' + id);
	await expect(page.getByTestId('connection')).toHaveAttribute('data-state', 'superseded');
	await page.getByRole('button', { name: 'Pakai tab ini' }).click();
	await expect(page.getByTestId('connection')).toHaveAttribute('data-state', 'connected');
	await other.close();
	expect(launches).toBe(1);
	expect(fs.existsSync(spawnFile)).toBe(false);
});

test('P2 not ready: Mulai desain directs to Siapkan without spawning', async ({ page }) => {
	useFixture('not-ready');
	// Refresh the server's 10 s cache before the persona flow.
	await gotoReady(page, '/siapkan');
	await expect(page.getByRole('heading', { name: 'Sambungan ke Studio' })).toBeVisible();
	await page.getByRole('button', { name: 'Periksa lagi' }).click();
	await expect(page.getByText('Belum login')).toBeVisible();

	const id = await walkPersonaToSummary(page);
	await startWith(page, 'Claude Code');
	// Studio shows the model and says the agent is not ready; Siapkan is one click away.
	await expect(page.getByTestId('launch-notice')).toContainText('Claude Code belum siap dibuka.');
	await page.getByRole('link', { name: 'Siapkan Claude Code' }).click();
	await expect(page).toHaveURL('/siapkan?next=launch&agent=claude-code&brief=' + id);
	await expect(page.getByRole('button', { name: 'Login', exact: true })).toBeVisible();
	const launch = page.getByRole('link', { name: 'Mulai desain sekarang' });
	await expect(launch).toHaveCount(0);
	expect(fs.existsSync(spawnFile)).toBe(false);
	expect(JSON.parse(fs.readFileSync(path.join(BRIEF_ROOT, 'active.json'), 'utf8')).briefId).toBe(id);

	useFixture('ready');
	await page.getByRole('button', { name: 'Periksa lagi' }).click();
	await expect(launch).toBeVisible();
	expect(fs.existsSync(spawnFile)).toBe(false);
	await launch.click();
	await expect(page.getByTestId('launch-notice')).toContainText('dibuka di jendela terminal baru');
	await expect(page).toHaveURL('/studio?brief=' + id);
	expect(fs.existsSync(spawnFile)).toBe(true);
});

test('menu: keyboard moves through two items; Escape and outside click save and launch nothing', async ({ page }) => {
	useFixture('ready');
	await page.setViewportSize({ width: 375, height: 667 });
	const id = await walkPersonaToSummary(page);
	const writes: string[] = [];
	page.on('request', (r) => { if (/\/(summary|activate|launch)$/.test(new URL(r.url()).pathname)) writes.push(r.url()); });
	const button = page.getByRole('button', { name: 'Mulai desain', exact: true });
	const claude = page.getByRole('menuitem', { name: 'Claude Code', exact: true });
	const antigravity = page.getByRole('menuitem', { name: 'Antigravity', exact: true });
	await expect(button).toHaveAttribute('aria-haspopup', 'menu');
	await expect(button).toHaveAttribute('aria-expanded', 'false');

	await button.click();
	await expect(button).toHaveAttribute('aria-expanded', 'true');
	await expect(page.getByRole('menuitem')).toHaveCount(2);
	await expect(claude).toBeFocused();
	await page.keyboard.press('ArrowDown');
	await expect(antigravity).toBeFocused();
	await page.keyboard.press('ArrowUp');
	await expect(claude).toBeFocused();
	await expect(claude).toBeInViewport({ ratio: 1 });
	await expect(antigravity).toBeInViewport({ ratio: 1 });
	await page.screenshot({ path: 'test-results/agent-menu-375.png' });
	await page.keyboard.press('Escape');
	await expect(page.getByRole('menu')).toHaveCount(0);
	await expect(button).toBeFocused();

	await page.keyboard.press('Enter');
	await expect(claude).toBeFocused();
	await page.keyboard.press('Escape');

	await button.click();
	await page.getByRole('heading', { level: 1 }).click();
	await expect(page.getByRole('menu')).toHaveCount(0);
	await expect(button).toHaveAttribute('aria-expanded', 'false');
	expect(writes).toEqual([]);
	expect(fs.existsSync(spawnFile)).toBe(false);
	expect(fs.existsSync(path.join(BRIEF_ROOT, id, 'design-brief.md'))).toBe(false);
});

test('not-ready Antigravity goes to Siapkan for Antigravity; a slow old answer is ignored', async ({ page }) => {
	useFixture('not-ready');
	await gotoReady(page, '/siapkan?agent=antigravity');
	await page.getByRole('button', { name: 'Periksa lagi' }).click();
	await expect(page.getByText('Belum login')).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Siapkan Antigravity', exact: true })).toBeVisible();

	const id = await walkPersonaToSummary(page);
	await startWith(page, 'Antigravity');
	await page.getByRole('link', { name: 'Siapkan Antigravity' }).click();
	await expect(page).toHaveURL('/siapkan?next=launch&agent=antigravity&brief=' + id);
	await expect(page.getByRole('heading', { name: 'Login Antigravity' })).toBeVisible();
	expect(fs.existsSync(spawnFile)).toBe(false);

	// Hold the Claude status answer, switch back to Antigravity, then let it arrive late.
	let release!: () => void;
	const held = new Promise<void>((resolve) => (release = resolve));
	await page.route('**/api/agent/status*', async (route) => {
		if (route.request().postDataJSON().agent === 'claude-code') await held;
		await route.continue();
	});
	await page.getByText('Claude Code', { exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Siapkan Claude Code', exact: true })).toBeVisible();
	await page.getByText('Antigravity', { exact: true }).click();
	await expect(page.getByRole('heading', { name: 'Login Antigravity' })).toBeVisible();
	const late = page.waitForResponse((r) => r.request().postDataJSON()?.agent === 'claude-code');
	release();
	await (await late).finished();
	await expect(page.getByRole('heading', { name: 'Login Antigravity' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Login Claude Code' })).toHaveCount(0);

	await page.getByRole('button', { name: 'Login', exact: true }).click();
	await expect.poll(() => fs.existsSync(spawnFile) && JSON.parse(fs.readFileSync(spawnFile, 'utf8')).args[1])
		.toBe(path.join(launchFolder, 'login-antigravity.cmd'));
});
