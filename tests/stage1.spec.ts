import { expect, test, type Page } from '@playwright/test';
import { createBrief, pressOn, readJson, selectRadio, tabTo } from './helpers';

async function next(page: Page) {
	await pressOn(page, page.getByRole('button', { name: 'Lanjut', exact: true }), 'Enter');
}
async function radio(page: Page, name: string) {
	await selectRadio(page, page.getByRole('radio', { name, exact: true }));
}
async function check(page: Page, name: string) {
	await pressOn(page, page.getByRole('checkbox', { name, exact: true }), 'Space');
}
async function heading(page: Page, text: string) {
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(text);
}

async function quickPathKeyboard(page: Page, b3: 'ya' | 'skip') {
	const screens: string[] = [];
	const see = async (t: string) => { await heading(page, t); screens.push(t); };

	await see('Rumah ini untuk siapa dan untuk apa?');
	await radio(page, 'Rumah pertama keluarga'); await next(page);
	await see('Rumah impianmu terasa…');
	await check(page, 'Tenang'); await check(page, 'Hijau'); await next(page);
	await see('Siapa saja yang akan tinggal?');
	await pressOn(page, page.getByRole('button', { name: 'Tambah Dewasa' }), 'Enter');
	await page.keyboard.press('Enter');
	await pressOn(page, page.getByRole('button', { name: 'Tambah Lansia' }), 'Enter');
	await next(page);
	await see('5–10 tahun lagi, apa yang mungkin berubah?');
	await check(page, 'Orang tua ikut tinggal'); await next(page);
	await see('Ada yang kesulitan naik tangga atau butuh akses tanpa undakan?');
	if (b3 === 'ya') { await radio(page, 'Ya'); await next(page); }
	else await pressOn(page, page.getByRole('button', { name: 'Lewati' }), 'Enter');
	await see('Siang hari di hari kerja, rumah biasanya…');
	await radio(page, 'Ada yang di rumah'); await next(page);
	await see('Bagaimana kebiasaan memasak?');
	await radio(page, 'Masak sederhana'); await next(page);
	await see('Di mana keluarga paling sering berkumpul?');
	await radio(page, 'Ruang keluarga/TV'); await next(page);
	await see('Seberapa sering rumah menerima tamu?');
	for (const g of ['tamu-formal', 'kerabat-menginap', 'kumpul-besar']) {
		await selectRadio(page, page.locator(`input[name="D1-${g}"][value="jarang"]`));
	}
	await next(page);
	await see('Tamu sebaiknya…');
	await radio(page, '2 dari 5'); await next(page);
	await see('Pilih yang lebih kamu suka');
	await radio(page, 'Terang-lapang'); await next(page);
	await see('Ruang khusus yang dibutuhkan');
	await check(page, 'Gudang'); await next(page);
	await see('Bagikan 10 koin ke yang paling penting');
	const add = page.getByRole('button', { name: 'Tambah Kamar tidur luas' });
	await tabTo(page, add);
	for (let i = 0; i < 10; i++) await page.keyboard.press('Enter');
	await next(page);
	await heading(page, 'Jalur cepat selesai 🎉');
	await pressOn(page, page.getByRole('button', { name: 'Lanjut ke lokasi' }), 'Enter');
	await page.waitForURL(/\/tahap-2\?brief=/);
	return screens;
}

test('E1 quick path with keyboard only, household with 1 elderly → profile saved', async ({ page, request }) => {
	const { brief } = await createBrief(request);
	await page.goto(`/tahap-1/A1?brief=${brief.briefId}`);
	const screens = await quickPathKeyboard(page, 'ya');
	expect(screens.length).toBe(13);
	const profile = readJson(brief.briefId, 'occupant-profile.json');
	expect(profile.path).toBe('quick');
	expect(profile.answers.B1.value.elderly).toBe(1);
	expect(profile.answers.B3).toEqual({ status: 'answered', value: 'ya' });
	expect(profile.signals.find((s: any) => s.id === 'stepFreeNeed').kind).toBe('hard-constraint');
	expect(Object.keys(profile.answers)).not.toContain('C3');
});

test('E1 negative: Lewati on B3 → saved skipped, no stepFreeNeed signal', async ({ page, request }) => {
	const { brief } = await createBrief(request);
	await page.goto(`/tahap-1/A1?brief=${brief.briefId}`);
	await quickPathKeyboard(page, 'skip');
	const profile = readJson(brief.briefId, 'occupant-profile.json');
	expect(profile.answers.B3).toEqual({ status: 'skipped' });
	expect(profile.signals.some((s: any) => s.id === 'stepFreeNeed')).toBe(false);
	expect(profile.signals.find((s: any) => s.id === 'groundFloorBedroomPreferred')?.kind).toBe('preference');
});
