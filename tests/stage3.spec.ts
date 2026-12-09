import { expect, test } from '@playwright/test';
import { createBrief, readJson } from './helpers';
import { buildProfile } from '../src/lib/onboarding/signals';
import { buildSiteDocument, notFetchedExternals, rectangleLonLat } from '../src/lib/onboarding/site';

const AT = '2026-12-09T10:00:00+07:00';
const A = (value: unknown) => ({ status: 'answered' as const, value });

test('E3 over budget: Lanjut disabled with "Kelebihan"; 2 floors → enabled', async ({ page, request }) => {
	const { brief } = await createBrief(request);
	const id = brief.briefId;
	const profile = buildProfile(id, 'quick', {
		B1: A({ adults: 2, toddlers: 1, schoolAge: 1, teens: 0, elderly: 0, liveInHelper: 0, pets: false }),
		C2: A('masak-sederhana')
	}, AT);
	const point = { lat: -7.757, lon: 110.398 };
	const site = buildSiteDocument(id, {
		point,
		lot: { source: 'dimensions', polygonLonLat: rectangleLonLat(point, 6, 12, 0), widthM: 6, depthM: 12, rotationDeg: 0 },
		frontEdges: [0],
		rules: { kdbPercent: 60, klb: null, gsbFrontM: 3, gsbSideM: null, gsbRearM: null, maxFloors: null }
	}, notFetchedExternals(), { status: 'not-fetched' }, AT);
	expect((await request.put(`/api/brief/${id}/profile`, { data: profile })).status()).toBe(204);
	expect((await request.put(`/api/brief/${id}/site`, { data: site })).status()).toBe(204);

	await page.goto(`/tahap-3?brief=${id}`);
	const lanjut = page.getByRole('button', { name: 'Lanjut', exact: true });
	await expect(page.getByRole('alert')).toContainText('Kelebihan');
	await expect(lanjut).toBeDisabled();
	await expect(page.getByRole('alert').getByRole('listitem').first()).toContainText('Kecilkan');

	await page.getByRole('button', { name: 'Coba 2 lantai' }).click();
	await expect(page.getByRole('alert')).toHaveCount(0);
	await expect(lanjut).toBeEnabled();
	await expect(page.getByText('Tangga ditambahkan otomatis')).toBeVisible();
	await lanjut.click();
	await page.waitForURL(/\/ringkasan\?brief=/);
	const program = readJson(id, 'room-program.json');
	expect(program.floors).toBe(2);
	expect(program.budget.status).toBe('ok');
	expect(program.rooms.some((r: any) => r.roomId === 'tangga' && r.assumption === true)).toBe(true);
});

test('E3 site skipped → budget unchecked banner, never over', async ({ page, request }) => {
	const { brief } = await createBrief(request);
	const id = brief.briefId;
	await request.put(`/api/brief/${id}/site`, { data: { schemaVersion: 'site-context-v1', siteId: id, dataClass: 'dummy', status: 'skipped' } });
	await page.goto(`/tahap-3?brief=${id}`);
	await expect(page.getByText('Lahan belum diketahui — anggaran luas tidak dicek.')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Lanjut', exact: true })).toBeEnabled();
});
