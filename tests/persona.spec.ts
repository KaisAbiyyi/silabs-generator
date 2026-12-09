import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { BRIEF_ROOT, blankTilePng, exists, gotoReady, readJson } from './helpers';
import { validate } from '../src/lib/schemas/validate';

test('E4 demo-keluarga-muda end-to-end → activate → files exist', async ({ page }) => {
	test.setTimeout(180_000);
	const tile = blankTilePng();
	await page.route('https://tile.openstreetmap.org/**', (route) =>
		route.fulfill({ status: 200, contentType: 'image/png', headers: { 'Access-Control-Allow-Origin': '*' }, body: tile }));

	await gotoReady(page, '/');
	await page.getByRole('combobox', { name: 'Pilih persona contoh' }).selectOption('demo-keluarga-muda');
	await page.getByRole('button', { name: 'Muat contoh' }).click();
	await page.waitForURL(/\/tahap-1\/A1\?brief=/);
	const id = new URL(page.url()).searchParams.get('brief')!;

	// Stage 1: the persona pre-fills every answer; the user still walks every screen.
	for (let i = 0; i < 40 && /\/tahap-1\//.test(page.url()); i++) {
		const toSite = page.getByRole('button', { name: /^(Lanjut ke lokasi|Selesai, lanjut ke lokasi)$/ });
		const before = page.url();
		if (await toSite.isVisible()) await toSite.click();
		else await page.getByRole('button', { name: 'Lanjut', exact: true }).click();
		await page.waitForFunction((u) => location.href !== u, before);
	}
	await page.waitForURL(/\/tahap-2\?brief=/);

	// Stage 2: L0..L5 pre-filled, compute, wait for save.
	await page.getByRole('button', { name: 'Lanjut', exact: true }).click(); // L0
	await page.getByRole('button', { name: 'Lanjut', exact: true }).click(); // L1
	await expect(page.getByTestId('pin')).toBeVisible();
	await page.getByRole('button', { name: 'Lanjut', exact: true }).click(); // L2
	await expect(page.getByTestId('lot-area')).toContainText(/±(119|120)/);
	await page.getByRole('button', { name: 'Lanjut', exact: true }).click(); // L3
	await page.getByRole('button', { name: 'Lanjut', exact: true }).click(); // L4
	await page.getByRole('button', { name: 'Hitung' }).click(); // L5
	await expect(page.getByTestId('site-saved')).toBeVisible({ timeout: 30_000 });
	await page.getByRole('button', { name: 'Lanjut ke program ruang' }).click();

	// Stage 3
	await page.waitForURL(/\/tahap-3\?brief=/);
	const lanjut = page.getByRole('button', { name: 'Lanjut', exact: true });
	await expect(lanjut).toBeEnabled();
	await lanjut.click();

	// Ringkasan
	await page.waitForURL(/\/ringkasan\?brief=/);
	const firstItem = page.locator('[data-item]').first();
	await firstItem.getByRole('radio', { name: 'Perlu dibetulkan' }).check({ force: true });
	await firstItem.getByRole('textbox').fill('x'.repeat(250));
	await expect(firstItem.getByRole('textbox')).toHaveValue('x'.repeat(200));
	await page.getByRole('button', { name: 'Mulai desain' }).click();
	await expect(page.getByTestId('agent-line')).toHaveText('Panggil read_brief() lalu desain rumah sesuai brief.');

	const active = JSON.parse(fs.readFileSync(path.join(BRIEF_ROOT, 'active.json'), 'utf8'));
	expect(active.briefId).toBe(id);
	for (const [file, schema] of [
		['occupant-profile.json', 'occupant-profile-v1'], ['site-context.json', 'site-context-v1'],
		['room-program.json', 'room-program-v1'], ['brief-summary.json', 'brief-summary-v1']
	] as const) {
		const v = validate(schema, readJson(id, file));
		expect(v.ok, `${file} ${JSON.stringify(v)}`).toBe(true);
	}
	const site = readJson(id, 'site-context.json');
	if (site.snapshot.status === 'answered') expect(exists(id, 'site-snapshot.png')).toBe(true);
	else expect(site.snapshot.status).toBe('failed');
	const summary = readJson(id, 'brief-summary.json');
	expect(summary.items[0]).toMatchObject({ rating: 'fix' });
	expect(summary.items[0].correction.length).toBe(200);
	expect(readJson(id, 'occupant-profile.json').dataClass).toBe('dummy');
});
