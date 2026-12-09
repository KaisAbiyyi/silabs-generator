import { expect, test } from '@playwright/test';
import { blankTilePng, createBrief, exists, gotoReady, readJson } from './helpers';
import { validate } from '../src/lib/schemas/validate';

test('E2 draw lot, mark road, KDB unknown, compute', async ({ page, request }) => {
	const { brief } = await createBrief(request);
	const id = brief.briefId;
	const hosts = new Set<string>();
	page.on('request', (r) => { const u = new URL(r.url()); if (u.protocol.startsWith('http') || u.protocol.startsWith('ws')) hosts.add(u.hostname); });
	const tile = blankTilePng();
	let tiles = 0;
	await page.route('https://tile.openstreetmap.org/**', (route) => {
		tiles++;
		return route.fulfill({ status: 200, contentType: 'image/png', headers: { 'Access-Control-Allow-Origin': '*' }, body: tile });
	});

	await gotoReady(page, `/tahap-2?brief=${id}`);
	await expect(page.getByText('Lokasi ini akan dikirim ke model AI yang kamu pilih')).toBeVisible();
	await page.getByRole('button', { name: 'Lanjut', exact: true }).click();

	// L1: search only on Enter (offline fixture)
	const box = page.getByRole('searchbox');
	await box.fill('Condongcatur');
	await box.press('Enter');
	const first = page.getByRole('list', { name: 'Hasil pencarian' }).getByRole('button').first();
	await first.click();
	await page.getByRole('button', { name: 'Lanjut', exact: true }).click();

	// L2: pin by clicking the map centre, then zoom in to lot scale
	const map = page.getByTestId('map');
	const bb = (await map.boundingBox())!;
	const cx = bb.x + bb.width / 2, cy = bb.y + bb.height / 2;
	await page.mouse.click(cx, cy);
	await expect(page.getByTestId('pin')).toBeVisible();
	await page.getByRole('button', { name: 'Zoom in' }).click();
	await page.getByRole('button', { name: 'Zoom in' }).click();
	await page.waitForTimeout(600);
	await page.getByRole('button', { name: 'Lanjut', exact: true }).click();

	// L3: draw a quadrilateral around the pin with Terra Draw, close on the first point
	await page.getByRole('tab', { name: 'Gambar di peta' }).click();
	await expect(page.getByText('bukan batas kavling resmi')).toBeVisible();
	const pts = [[-70, -60], [70, -60], [70, 70], [-70, 70]] as const;
	for (const [dx, dy] of pts) { await page.mouse.move(cx + dx, cy + dy); await page.mouse.click(cx + dx, cy + dy); await page.waitForTimeout(250); }
	await page.mouse.move(cx + pts[0][0], cy + pts[0][1]);
	await page.mouse.click(cx + pts[0][0], cy + pts[0][1]);
	await expect(page.getByTestId('lot-area')).toBeVisible();
	await page.getByRole('button', { name: 'Lanjut', exact: true }).click();

	// L4: mark side 1 as road
	await page.getByRole('checkbox', { name: /^Sisi 1/ }).check();
	await page.getByRole('button', { name: 'Lanjut', exact: true }).click();

	// L5: every rule "Tidak tahu" (default) → assumption note, then compute
	await expect(page.getByTestId('assumption-note')).toContainText('asumsi');
	await page.getByRole('button', { name: 'Hitung' }).click();

	// L6
	const card = page.getByTestId('site-summary');
	await expect(card).toContainText('asumsi');
	await expect(page.getByTestId('site-saved')).toBeVisible({ timeout: 30_000 });

	const site = readJson(id, 'site-context.json');
	const v = validate('site-context-v1', site);
	expect(v.ok, JSON.stringify(v)).toBe(true);
	expect(site.lot.source).toBe('drawn');
	expect(site.lot.polygonLonLat.length).toBe(4);
	expect(site.lot.frontEdges).toMatchObject({ status: 'answered', source: 'user', edges: [0] });
	expect(site.rules.kdbPercent).toEqual({ status: 'unknown', assumedValue: 60, assumption: true });
	expect(site.derived.maxFootprintM2.dependsOnAssumption).toBe(true);
	expect(site.risk.label).toBe('indikatif, bukan kajian risiko resmi');
	expect(site.risk.point.status).toBe('not-fetched');
	expect(['answered', 'failed']).toContain(site.snapshot.status);
	if (site.snapshot.status === 'answered') expect(exists(id, 'site-snapshot.png')).toBe(true);
	expect(tiles).toBeGreaterThan(0);

	// negative: no browser request to any host except mocked tiles and 127.0.0.1
	expect([...hosts].filter((h) => h !== '127.0.0.1' && h !== 'tile.openstreetmap.org')).toEqual([]);
});

test('E2b skipping the stage writes only the skipped block', async ({ page, request }) => {
	const { brief } = await createBrief(request);
	await gotoReady(page, `/tahap-2?brief=${brief.briefId}`);
	await page.getByRole('button', { name: 'Lewati tahap lokasi' }).click();
	await page.waitForURL(/\/tahap-3\?brief=/);
	const site = readJson(brief.briefId, 'site-context.json');
	expect(Object.keys(site).sort()).toEqual(['dataClass', 'schemaVersion', 'siteId', 'status']);
	expect(site.status).toBe('skipped');
});
