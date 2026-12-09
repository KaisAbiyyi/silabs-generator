import { expect, type Page } from '@playwright/test';
import { blankTilePng, gotoReady } from './helpers';

export async function walkPersonaToSummary(page: Page) {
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
	return id;
}
