import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { BRIEF_ROOT, blankTilePng, exists, gotoReady, readJson } from './helpers';
import { validate } from '../src/lib/schemas/validate';
import cibodas from '../fixtures/personas/demo-cibodas.json' with { type: 'json' };

test('E4 demo-keluarga-muda end-to-end → activate → files exist', async ({ page }) => {
	test.setTimeout(180_000);
	const tile = blankTilePng();
	await page.route('https://tile.openstreetmap.org/**', (route) =>
		route.fulfill({ status: 200, contentType: 'image/png', headers: { 'Access-Control-Allow-Origin': '*' }, body: tile }));

	await gotoReady(page, '/');
	await page.getByRole('combobox', { name: 'Pilih persona contoh' }).selectOption('demo-keluarga-muda');
	await page.getByRole('button', { name: 'Muat contoh' }).click();
	await page.waitForURL(/\/tahap-1\/S0\?brief=/);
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
	expect(exists(id, 'design-brief.md')).toBe(true);
	for (const [file, schema] of [
		['occupant-profile.json', 'occupant-profile-v1'], ['site-context.json', 'site-context-v1'],
		['room-program.json', 'room-program-v2'], ['brief-summary.json', 'brief-summary-v1']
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

test('Cibodas persona retains original story, site facts and exact rooms through activation', async ({ page }) => {
	await gotoReady(page, '/');
	await page.getByRole('combobox', { name: 'Pilih persona contoh' }).selectOption('demo-cibodas');
	await page.getByRole('button', { name: 'Muat contoh' }).click();
	await page.waitForURL(/\/tahap-1\/S0\?brief=/);
	const id = new URL(page.url()).searchParams.get('brief')!;
	await expect(page.getByRole('textbox')).toHaveValue(cibodas.story.entries[0].text);
	for (let i = 0; i < 40 && /\/tahap-1\//.test(page.url()); i++) {
		const toSite = page.getByRole('button', { name: 'Lanjut ke lokasi', exact: true });
		const next = page.getByRole('button', { name: 'Lanjut', exact: true });
		const before = page.url();
		if (await toSite.isVisible()) await toSite.click();
		else if (await next.isEnabled()) await next.click();
		else await page.getByRole('button', { name: 'Lewati', exact: true }).click();
		await page.waitForFunction((u) => location.href !== u, before);
	}
	await page.waitForURL(/\/tahap-2\?brief=/);
	await page.getByRole('button', { name: 'Isi tanpa peta' }).click();
	await expect(page.getByLabel('Lebar lahan (m)')).toHaveValue('8');
	await expect(page.getByLabel(/Cerita tentang lokasi/)).toHaveValue(cibodas.story.entries[1].text);
	await page.getByRole('button', { name: 'Lanjut ke program ruang' }).click();
	await page.waitForURL(/\/tahap-3\?brief=/);
	await expect(page.getByLabel(/Cerita tentang program ruang/)).toHaveValue(cibodas.story.entries[2].text);
	await expect(page.locator('[data-room="ruang-keluarga"]')).toContainText('18 m²');
	await page.getByRole('button', { name: 'Lanjut', exact: true }).click();
	await page.waitForURL(/\/ringkasan\?brief=/);
	await expect(page.locator('[data-item]')).toHaveCount(9);
	await page.getByRole('button', { name: 'Mulai desain' }).click();
	await expect(page.getByTestId('agent-line')).toBeVisible();
	expect(readJson(id, 'owner-story.json').entries).toEqual(cibodas.story.entries);
	expect(readJson(id, 'owner-story.json').siteFacts).toEqual(cibodas.story.siteFacts);
	const md = fs.readFileSync(path.join(BRIEF_ROOT, id, 'design-brief.md'), 'utf8');
	for (const entry of cibodas.story.entries) expect(md).toContain('> ' + entry.text);
	expect(md).toContain('4 × 4.5');
	expect(md).toContain('3.5 × 3.5');
	expect(md).toContain('3 × 3');
});
