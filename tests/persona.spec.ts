import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { BRIEF_ROOT, exists, gotoReady, readJson } from './helpers';
import { walkPersonaToSummary } from './persona-flow';
import { validate } from '../src/lib/schemas/validate';
import cibodas from '../fixtures/personas/demo-cibodas.json' with { type: 'json' };

test('E4 demo-keluarga-muda end-to-end → activate → files exist', async ({ page }) => {
	test.setTimeout(180_000);
	const id = await walkPersonaToSummary(page);

	// Ringkasan
	await page.waitForURL(/\/ringkasan\?brief=/);
	const firstItem = page.locator('[data-item]').first();
	await firstItem.getByRole('radio', { name: 'Perlu dibetulkan' }).check({ force: true });
	await firstItem.getByRole('textbox').fill('x'.repeat(250));
	await expect(firstItem.getByRole('textbox')).toHaveValue('x'.repeat(200));
	await page.getByRole('button', { name: 'Mulai desain' }).click();
	await page.getByRole('menuitem', { name: 'Claude Code' }).click();
	// Studio takes over; the sentence for an agent started by hand is on Siapkan.
	await expect(page.getByTestId('launch-notice')).toHaveAttribute('data-phase', 'started');
	await gotoReady(page, `/siapkan?next=launch&agent=claude-code&brief=${id}`);
	await expect(page.getByTestId('agent-line')).toBeHidden();
	await page.getByText('Jalankan agent sendiri', { exact: true }).click();
	await expect(page.getByTestId('agent-line')).toBeVisible();
	await expect(page.getByTestId('agent-line')).toHaveText("Pakai MCP server silabs. Panggil read_brief('narrative') lalu desain rumah sesuai brief.");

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
	await page.getByRole('menuitem', { name: 'Claude Code' }).click();
	await expect(page).toHaveURL('/studio?brief=' + id);
	expect(readJson(id, 'owner-story.json').entries).toEqual(cibodas.story.entries);
	expect(readJson(id, 'owner-story.json').siteFacts).toEqual(cibodas.story.siteFacts);
	const md = fs.readFileSync(path.join(BRIEF_ROOT, id, 'design-brief.md'), 'utf8');
	for (const entry of cibodas.story.entries) expect(md).toContain('> ' + entry.text);
	expect(md).toContain('4 × 4.5');
	expect(md).toContain('3.5 × 3.5');
	expect(md).toContain('3 × 3');
});
