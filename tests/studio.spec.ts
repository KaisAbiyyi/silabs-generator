import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

import { BRIEF_ROOT, gotoReady } from './helpers';

const golden = path.join(process.cwd(), 'unit', 'engine', 'fixtures', 'tests', 'interop', 'goldens', 'two-room-door-seam.bomc');

function newBrief(suffix: string) {
	const id = `b-20261230-120000-${suffix}`;
	const dir = path.join(BRIEF_ROOT, id);
	fs.rmSync(dir, { recursive: true, force: true });
	fs.mkdirSync(dir, { recursive: true });
	return { id, model: path.join(dir, 'model.bomc') };
}

const viewport = (page: Page) => page.getByTestId('viewport');
const saveState = (page: Page) => page.getByTestId('save-state');

test('Studio saves a model into the brief, opens a .bomc and loads the saved one again', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	const brief = newBrief('a001');
	await gotoReady(page, `/studio?brief=${brief.id}`);
	await expect(viewport(page)).toHaveAttribute('data-phase', 'ready');
	await expect(saveState(page)).toHaveText('Model baru');
	expect(fs.existsSync(brief.model)).toBe(false);

	const downloading = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Unduh .bomc' }).click();
	const copy = await (await downloading).path();

	await page.getByRole('button', { name: 'Simpan' }).click();
	await expect(saveState(page)).toHaveText('Tersimpan');
	expect(fs.readFileSync(brief.model).subarray(0, 4).toString('latin1')).toBe('BOMC');

	// A file from disk is not the brief's model until it is saved.
	await page.getByLabel('Buka file .bomc').setInputFiles({ name: 'salinan.bomc', mimeType: 'application/octet-stream', buffer: fs.readFileSync(copy) });
	await expect(saveState(page)).toHaveText('Belum disimpan');
	await page.getByRole('button', { name: 'Simpan' }).click();
	await expect(saveState(page)).toHaveText('Tersimpan');

	await page.reload();
	await expect(viewport(page)).toHaveAttribute('data-phase', 'ready');
	await expect(saveState(page)).toHaveText('Tersimpan');
	expect(errors).toEqual([]);
});

test('a file this model cannot edit is shown read-only', async ({ page }) => {
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	const brief = newBrief('a004');
	await gotoReady(page, `/studio?brief=${brief.id}`);
	await expect(viewport(page)).toHaveAttribute('data-phase', 'ready');
	await page.getByLabel('Buka file .bomc').setInputFiles(golden);
	await expect(page.getByText('Hanya lihat', { exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Simpan' })).toBeDisabled();

	const downloading = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Unduh .bomc' }).click();
	expect(fs.readFileSync(await (await downloading).path())).toEqual(fs.readFileSync(golden));
	await page.screenshot({ path: 'test-results/studio-viewer.png' });
	expect(fs.existsSync(brief.model)).toBe(false);
	expect(errors).toEqual([]);
});

test('a saved model that cannot be read is reported and never replaced', async ({ page }) => {
	const brief = newBrief('a002');
	fs.writeFileSync(brief.model, 'not a model');
	await gotoReady(page, `/studio?brief=${brief.id}`);
	await expect(page.getByRole('alert')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Simpan' })).toBeDisabled();
	expect(fs.readFileSync(brief.model, 'utf8')).toBe('not a model');
});

test('the model endpoint refuses other pages', async ({ request }) => {
	const brief = newBrief('a003');
	const url = `/api/brief/${brief.id}/model`;
	expect((await request.get(url)).status()).toBe(403);
	expect((await request.put(url, { data: Buffer.from('x'), headers: { 'x-silabs-token': 'wrong' } })).status()).toBe(403);
});

test('a model larger than a default server body limit can be saved', async ({ request, baseURL }) => {
	const brief = newBrief('a004');
	const token = /agentToken:"([0-9a-f]{32})"/.exec(await (await request.get('/')).text())![1];
	const header = fs.readFileSync(golden).subarray(0, 32);
	const bytes = Buffer.concat([header, Buffer.alloc(5 * 1024 * 1024)]);
	const response = await request.put(`/api/brief/${brief.id}/model`, {
		data: bytes, headers: { 'x-silabs-token': token, origin: baseURL!, 'content-type': 'application/octet-stream' }
	});
	expect(response.status()).toBe(200);
	expect(fs.statSync(brief.model).size).toBe(bytes.length);
});
