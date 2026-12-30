import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

import { BRIEF_ROOT, gotoReady } from './helpers';
import { walkPersonaToSummary } from './persona-flow';

const launchFolder = path.join(BRIEF_ROOT, '.launch');
const fixtureFile = path.join(launchFolder, 'fake-status.json');
const spawnFile = path.join(launchFolder, 'fake-spawn.json');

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

for (const { label, script } of [
	{ label: 'Claude Code', script: 'run-claude-' },
	{ label: 'Antigravity', script: 'run-antigravity-' }
] as const) test('P2 ready: choosing ' + label + ' opens the launched state and records its script', async ({ page }) => {
	useFixture('ready');
	const id = await walkPersonaToSummary(page);

	// Read the brief folder while the launch request is held, i.e. before the server can spawn.
	let atLaunch: { activeId: string; narrative: string } | undefined;
	await page.route('**/api/agent/launch', async (route) => {
		const activeId = JSON.parse(fs.readFileSync(path.join(BRIEF_ROOT, 'active.json'), 'utf8')).briefId;
		const file = path.join(BRIEF_ROOT, activeId, 'design-brief.md');
		atLaunch = { activeId, narrative: fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '' };
		await route.continue();
	});

	await startWith(page, label);
	await expect(page.getByText(label + ' sedang bekerja di jendela terminal baru. Lihat hasilnya di Editor.')).toBeVisible();
	const editor = page.getByRole('link', { name: 'Buka Editor Sibambo' });
	await expect(editor).toHaveAttribute('href', 'http://127.0.0.1:5175');
	await expect(editor).toHaveAttribute('target', '_blank');
	expect(atLaunch?.activeId).toBe(id);
	expect(atLaunch?.narrative.startsWith('# Brief desain')).toBe(true);
	const spawn = JSON.parse(fs.readFileSync(spawnFile, 'utf8'));
	expect(spawn.file).toBe('cmd.exe');
	expect(spawn.args).toEqual(['/k', path.join(launchFolder, script + id + '.cmd')]);
	expect(JSON.parse(fs.readFileSync(path.join(BRIEF_ROOT, 'active.json'), 'utf8')).briefId).toBe(id);
});

test('P2 not ready: Mulai desain directs to Siapkan without spawning', async ({ page }) => {
	useFixture('not-ready');
	// Refresh the server's 10 s cache before the persona flow.
	await gotoReady(page, '/siapkan');
	await expect(page.getByRole('heading', { name: 'Sambungan brief ke Editor' })).toBeVisible();
	await page.getByRole('button', { name: 'Periksa lagi' }).click();
	await expect(page.getByText('Belum login')).toBeVisible();

	const id = await walkPersonaToSummary(page);
	await startWith(page, 'Claude Code');
	await expect(page).toHaveURL('/siapkan?next=launch&agent=claude-code&brief=' + id);
	await expect(page.getByRole('button', { name: 'Login', exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Nyalakan Editor' })).toBeVisible();
	const launch = page.getByRole('button', { name: 'Mulai desain sekarang' });
	await expect(launch).toHaveCount(0);
	expect(fs.existsSync(spawnFile)).toBe(false);
	expect(JSON.parse(fs.readFileSync(path.join(BRIEF_ROOT, 'active.json'), 'utf8')).briefId).toBe(id);

	useFixture('ready');
	await page.getByRole('button', { name: 'Periksa lagi' }).click();
	await expect(launch).toBeVisible();
	expect(fs.existsSync(spawnFile)).toBe(false);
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
	await expect(page.getByRole('heading', { name: 'Siapkan Antigravity dan Editor' })).toBeVisible();

	const id = await walkPersonaToSummary(page);
	await startWith(page, 'Antigravity');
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
	await expect(page.getByRole('heading', { name: 'Siapkan Claude Code dan Editor' })).toBeVisible();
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
