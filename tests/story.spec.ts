import { expect, test } from '@playwright/test';
import { createBrief, exists, gotoReady, readJson } from './helpers';
import { validate } from '../src/lib/schemas/validate';

test('P1 S0 story saved, LF form saved + site skipped, room exact size, pesan saved', async ({ page, request }) => {
	const { brief } = await createBrief(request);
	const id = brief.briefId;

	// S0: story saved on Lanjut
	await gotoReady(page, `/tahap-1/S0?brief=${id}`);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ceritakan rumah impianmu dengan kata-katamu sendiri');
	const s0Box = page.getByRole('textbox');
	await expect(s0Box).toHaveAttribute('rows', '8');
	await expect(page.getByText('0/2000')).toBeVisible();
	const s0Text = 'Setelah seharian bekerja, saya ingin rumah langsung terasa adem dan aman untuk anak.';
	await s0Box.fill(s0Text);
	await expect(page.getByText(`${s0Text.length}/2000`)).toBeVisible();
	await page.getByRole('button', { name: 'Lanjut', exact: true }).click();
	await page.waitForURL(/\/tahap-1\/A1\?brief=/);

	const afterS0 = readJson(id, 'owner-story.json');
	expect(validate('owner-story-v1', afterS0).ok).toBe(true);
	expect(afterS0.entries).toEqual([
		{ stage: 'profil', text: 'Setelah seharian bekerja, saya ingin rumah langsung terasa adem dan aman untuk anak.' }
	]);

	// Tahap 2: L0 -> Isi tanpa peta -> LF form saved and site skipped
	await gotoReady(page, `/tahap-2?brief=${id}`);
	await page.getByRole('button', { name: 'Isi tanpa peta' }).click();
	await page.getByLabel('Lebar lahan (m)').fill('8');
	await page.getByLabel('Panjang lahan (m)').fill('12');
	await page.getByLabel('Posisi lahan').selectOption('hook');
	await page.getByLabel('Menghadap').selectOption('barat-daya');
	await page.getByLabel('Lebar jalan depan (m)').fill('4');
	await page.getByLabel('Kondisi samping').selectOption('gang');
	await page.getByLabel('Lebar akses samping (m)').fill('1.5');
	await page.getByLabel('Tingkat kebisingan').selectOption('sedang');
	await page.getByLabel('Angin dominan dari').selectOption('barat-laut');
	await page.getByLabel('Suhu siang min (°C)').fill('33');
	await page.getByLabel('Suhu siang maks (°C)').fill('35');
	await page.getByLabel(/Catatan kondisi tanah/).fill('lempung merah padat, muka air tanah ±1,8 m');
	await page.getByLabel(/Cerita tentang lokasi/).fill('Lahan hook di kawasan permukiman padat.');
	await page.getByRole('button', { name: 'Lanjut ke program ruang' }).click();
	await page.waitForURL(/\/tahap-3\?brief=/);

	const site = readJson(id, 'site-context.json');
	expect(Object.keys(site).sort()).toEqual(['dataClass', 'schemaVersion', 'siteId', 'status']);
	expect(site.status).toBe('skipped');

	const afterLF = readJson(id, 'owner-story.json');
	expect(validate('owner-story-v1', afterLF).ok).toBe(true);
	expect(afterLF.siteFacts).toMatchObject({
		status: 'answered',
		lotWidthM: 8,
		lotDepthM: 12,
		position: 'hook',
		facing: 'barat-daya',
		frontRoadWidthM: 4,
		sideCondition: 'gang',
		sideWidthM: 1.5,
		noise: 'sedang',
		windFrom: 'barat-laut',
		dayTempC: { min: 33, max: 35 },
		soilNote: 'lempung merah padat, muka air tanah ±1,8 m'
	});
	expect(afterLF.entries.find((e: any) => e.stage === 'lokasi')?.text).toBe('Lahan hook di kawasan permukiman padat.');

	// Tahap 3: exact room dimensions (Ukuran pasti) + program story
	const familyCard = page.locator('[data-room="ruang-keluarga"]');
	await familyCard.getByRole('checkbox', { name: 'Ukuran pasti' }).check();
	await expect(familyCard.getByRole('radio', { name: 'Ruang keluarga ukuran M' })).toBeDisabled();
	await familyCard.getByLabel('Lebar Ruang keluarga (m)').fill('4');
	await familyCard.getByLabel('Panjang Ruang keluarga (m)').fill('4.5');
	await expect(familyCard).toContainText('18 m²');

	await page.getByLabel(/Cerita tentang program ruang/).fill('Ruang tamu menyatu dengan ruang keluarga.');
	await page.getByRole('button', { name: 'Lanjut', exact: true }).click();
	await page.waitForURL(/\/ringkasan\?brief=/);

	const program = readJson(id, 'room-program.json');
	expect(validate('room-program-v2', program).ok).toBe(true);
	expect(program.schemaVersion).toBe('room-program-v2');
	const fam = program.rooms.find((r: any) => r.roomId === 'ruang-keluarga');
	expect(fam).toMatchObject({ size: 'custom', areaM2: 18, dimensionsM: { widthM: 4, depthM: 4.5 }, source: 'user' });

	// Ringkasan: Pesan untuk arsitek (AI) saved as stage pesan
	const pesanBox = page.getByLabel(/Pesan untuk arsitek \(AI\)/);
	await pesanBox.fill('Tolong beri kanopi teduh di sisi barat daya.');
	await pesanBox.blur();
	await expect.poll(() => {
		if (!exists(id, 'owner-story.json')) return '';
		return readJson(id, 'owner-story.json').entries.find((e: any) => e.stage === 'pesan')?.text ?? '';
	}).toBe('Tolong beri kanopi teduh di sisi barat daya.');
});

test('Ringkasan keeps Pesan and Mulai desain disabled until the brief has loaded', async ({ page, request }) => {
	const { brief } = await createBrief(request);
	const id = brief.briefId;
	let release!: () => void;
	const held = new Promise<void>((resolve) => (release = resolve));
	await page.route(`**/api/brief/${id}`, async (route) => {
		if (route.request().method() === 'GET') await held;
		await route.continue();
	});

	await gotoReady(page, `/ringkasan?brief=${id}`);
	const pesanBox = page.getByLabel(/Pesan untuk arsitek \(AI\)/);
	const start = page.getByRole('button', { name: 'Mulai desain', exact: true });
	await expect(page.getByText('Memuat…')).toBeVisible();
	await expect(pesanBox).toBeDisabled();
	await expect(start).toBeDisabled();

	release();
	await expect(pesanBox).toBeEnabled();
	await expect(start).toBeEnabled();
	await pesanBox.fill('Utamakan teras yang teduh.');
	await pesanBox.blur();
	await expect.poll(() => {
		if (!exists(id, 'owner-story.json')) return '';
		return readJson(id, 'owner-story.json').entries.find((e: any) => e.stage === 'pesan')?.text ?? '';
	}).toBe('Utamakan teras yang teduh.');
});

test('P1 negative: Lewati on S0 stores no entry; PUT unknown brief story returns 404', async ({ page, request }) => {
	const { brief } = await createBrief(request);
	const id = brief.briefId;

	await gotoReady(page, `/tahap-1/S0?brief=${id}`);
	await page.getByRole('button', { name: 'Lewati' }).click();
	await page.waitForURL(/\/tahap-1\/A1\?brief=/);

	if (exists(id, 'owner-story.json')) {
		const story = readJson(id, 'owner-story.json');
		expect(story.entries.some((e: any) => e.stage === 'profil')).toBe(false);
	}

	const res = await request.put('/api/brief/b-20261209-101010-dead/story', {
		data: {
			schemaVersion: 'owner-story-v1',
			briefId: 'b-20261209-101010-dead',
			dataClass: 'dummy',
			entries: [],
			siteFacts: { status: 'skipped' },
			provenance: { app: 'silabs-generator', version: '0.1.0', updatedAt: '2026-12-09T10:00:00+07:00' }
		}
	});
	expect(res.status()).toBe(404);
});

test('Stage 2 skip clears previously saved site facts', async ({ page, request }) => {
	const { brief } = await createBrief(request);
	const id = brief.briefId;
	await gotoReady(page, `/tahap-2?brief=${id}`);
	await page.getByRole('button', { name: 'Isi tanpa peta' }).click();
	await page.getByLabel('Lebar lahan (m)').fill('8');
	await page.getByRole('button', { name: 'Lanjut ke program ruang' }).click();
	await page.waitForURL(/\/tahap-3\?brief=/);
	expect(readJson(id, 'owner-story.json').siteFacts).toEqual({ status: 'answered', lotWidthM: 8 });
	await gotoReady(page, `/tahap-2?brief=${id}`);
	await page.getByRole('button', { name: 'Lewati tahap lokasi' }).click();
	await page.waitForURL(/\/tahap-3\?brief=/);
	expect(readJson(id, 'owner-story.json').siteFacts).toEqual({ status: 'skipped' });
	expect(readJson(id, 'site-context.json').status).toBe('skipped');
});
