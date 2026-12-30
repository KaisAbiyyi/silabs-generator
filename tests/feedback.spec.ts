// The first testers' reports: reaching the house from the home page, moving around it, a readable
// summary, and an Antigravity that does not load the playground's MCP settings.
import { expect, test, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { BRIEF_ROOT, createBrief, exists, gotoReady } from './helpers';

const golden = path.join(process.cwd(), 'unit', 'engine', 'fixtures', 'tests', 'interop', 'goldens', 'two-room-door-seam.bomc');
const ready = (page: Page) => expect(page.getByTestId('viewport')).toHaveAttribute('data-phase', 'ready');

test('a .bomc opens from the home page and is reached again without the questions', async ({ page }) => {
	await gotoReady(page, '/');
	const count = () => fs.readdirSync(BRIEF_ROOT).filter((name) => name.startsWith('b-')).length;
	const before = count();
	await page.getByLabel('File .bomc').setInputFiles({ name: 'salah.bomc', mimeType: 'application/octet-stream', buffer: Buffer.from('bukan model') });
	await expect(page.getByRole('alert')).toContainText('bukan .bomc');
	expect(count()).toBe(before);

	await page.getByLabel('File .bomc').setInputFiles(golden);
	await page.waitForURL(/\/studio\?brief=/);
	await ready(page);
	const id = new URL(page.url()).searchParams.get('brief')!;
	expect(exists(id, 'model.bomc')).toBe(true);
	await page.getByRole('link', { name: '← Beranda' }).click();
	const row = page.locator(`[data-brief="${id}"]`);
	await expect(row).toContainText('3D tersimpan');
	await expect(row.getByRole('link', { name: 'Perbaiki ringkasan' })).toHaveCount(0);
	await row.getByRole('link', { name: 'Buka 3D' }).click();
	await ready(page);
});

test('the view can be moved by hand or with the scroll button, and the axes can be hidden', async ({ page, request }) => {
	const { brief } = await createBrief(request);
	fs.copyFileSync(golden, path.join(BRIEF_ROOT, brief.briefId, 'model.bomc'));
	await gotoReady(page, `/studio?brief=${brief.briefId}`);
	await ready(page);
	const canvas = page.getByTestId('viewport').locator('canvas');
	const box = (await canvas.boundingBox())!;
	// The toolbar lies over the canvas and changes with the tool.
	const shot = () => canvas.screenshot({ style: '.studio-tools { visibility: hidden; }' });
	const drag = async (button: 'left' | 'middle') => {
		await page.mouse.move(box.x + 500, box.y + 350);
		await page.mouse.down({ button });
		await page.mouse.move(box.x + 620, box.y + 420, { steps: 4 });
		await page.mouse.up({ button });
	};
	const tool = (name: string) => page.getByRole('toolbar', { name: 'Alat tampilan' }).getByRole('button', { name });

	const withAxes = await shot();
	await tool('Garis').click();
	await expect(tool('Garis')).toHaveAttribute('aria-pressed', 'false');
	await expect.poll(async () => (await shot()).equals(withAxes)).toBe(false);

	// The same drag by hand and by scroll button gives the same picture; turning gives another.
	await tool('Pas layar').click();
	await drag('middle');
	const middle = await shot();
	await tool('Pas layar').click();
	await tool('Geser').click();
	await drag('left');
	expect((await shot()).equals(middle)).toBe(true);
	await tool('Pas layar').click();
	await tool('Putar').click();
	await drag('left');
	expect((await shot()).equals(middle)).toBe(false);

	// The keyboard shortcut and the buttons agree.
	await canvas.evaluate((element) => { (element as HTMLElement).tabIndex = -1; (element as HTMLElement).focus(); });
	await page.keyboard.press('h');
	await expect(tool('Geser')).toHaveAttribute('aria-pressed', 'true');
});

test('the summary is laid out, not raw Markdown, and Studio is within reach', async ({ page, request }) => {
	const { brief } = await createBrief(request, 'demo-cibodas');
	await gotoReady(page, `/tahap-3?brief=${brief.briefId}`);
	await page.getByRole('button', { name: 'Lanjut', exact: true }).click();
	await page.waitForURL(/\/ringkasan\?brief=/);
	await expect(page.locator('[data-item="sec-5"] table')).toBeVisible();
	await expect(page.locator('[data-item="sec-1"] blockquote').first()).toBeVisible();
	const text = await page.locator('main, section').first().innerText();
	expect(text).not.toMatch(/\*\*|\| ---|^> |^_/m);
	await expect(page.getByRole('link', { name: 'Buka 3D saja' })).toBeInViewport();
	await page.screenshot({ path: 'test-results/summary-desktop.png', fullPage: true });
	await page.setViewportSize({ width: 375, height: 740 });
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
	await page.screenshot({ path: 'test-results/summary-375.png' });
	await gotoReady(page, '/');
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.screenshot({ path: 'test-results/home.png' });
});

test('Antigravity that stays silent is offered the computer-wide connection', async ({ page, request }) => {
	const { brief } = await createBrief(request);
	const id = brief.briefId;
	fs.writeFileSync(path.join(BRIEF_ROOT, id, 'design-brief.md'), '# Brief\n');
	fs.writeFileSync(path.join(BRIEF_ROOT, 'active.json'), JSON.stringify({ schemaVersion: 'brief-active-v1', briefId: id, activatedAt: '2026-12-30T13:00:00+07:00' }));
	const fake = path.join(BRIEF_ROOT, '.launch', 'fake-link.json');
	fs.rmSync(fake, { force: true });
	await page.clock.install();
	await gotoReady(page, `/studio?brief=${id}&launch=antigravity`);
	await expect(page.getByTestId('launch-notice')).toHaveAttribute('data-phase', 'started');
	await expect(page.getByTestId('silent')).toHaveCount(0);
	await page.clock.fastForward(121_000);
	await expect(page.getByTestId('silent')).toBeVisible();
	expect(fs.existsSync(fake)).toBe(false);
	await page.screenshot({ path: 'test-results/silent.png' });
	await page.getByRole('button', { name: 'Pasang sambungan cadangan' }).click();
	await expect(page.getByText('Terpasang.')).toBeVisible();
	expect(JSON.parse(fs.readFileSync(fake, 'utf8')).args.slice(0, 2)).toEqual(['mcp', 'add']);
});

// A real house from a tester; run by hand with SILABS_SAMPLE=<file>.
test('a sample file opens for editing', async ({ page }) => {
	test.skip(!process.env.SILABS_SAMPLE, 'no sample given');
	await gotoReady(page, '/');
	await page.getByLabel('File .bomc').setInputFiles(process.env.SILABS_SAMPLE!);
	await page.waitForURL(/\/studio\?brief=/);
	const start = Date.now();
	await expect(page.getByTestId('viewport')).toHaveAttribute('data-phase', 'ready', { timeout: 60_000 });
	console.log(`sample ready after ${Date.now() - start} ms`);
	await expect(page.getByTestId('save-state')).toHaveText('Tersimpan');
	await page.getByRole('button', { name: 'Denah', exact: true }).click();
	await expect(page.getByRole('dialog', { name: 'Denah 2D' }).locator('.poche').first()).toBeAttached();
	await page.screenshot({ path: 'test-results/sample.png' });
	await page.getByRole('button', { name: 'Tutup denah' }).click();
	await page.getByRole('button', { name: 'Garis' }).click();
	await page.setViewportSize({ width: 375, height: 740 });
	await page.screenshot({ path: 'test-results/sample-375.png' });
});
