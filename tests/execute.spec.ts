import { expect, test } from '@playwright/test';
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

test('P2 ready: Mulai desain opens the launched state and records the expected script', async ({ page }) => {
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

	await page.getByRole('button', { name: 'Mulai desain', exact: true }).click();
	await expect(page.getByText('Claude Code sedang bekerja di jendela terminal baru. Lihat hasilnya di Editor.')).toBeVisible();
	const editor = page.getByRole('link', { name: 'Buka Editor Sibambo' });
	await expect(editor).toHaveAttribute('href', 'http://127.0.0.1:5175');
	await expect(editor).toHaveAttribute('target', '_blank');
	expect(atLaunch?.activeId).toBe(id);
	expect(atLaunch?.narrative.startsWith('# Brief desain')).toBe(true);
	const spawn = JSON.parse(fs.readFileSync(spawnFile, 'utf8'));
	expect(spawn.file).toBe('cmd.exe');
	expect(spawn.args).toEqual(['/k', path.join(launchFolder, 'run-claude-' + id + '.cmd')]);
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
	await page.getByRole('button', { name: 'Mulai desain', exact: true }).click();
	await expect(page).toHaveURL('/siapkan?next=launch&brief=' + id);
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
