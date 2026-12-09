import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { BRIEF_ROOT, exists, readJson } from './helpers';
import { walkPersonaToSummary } from './persona-flow';
import { validate } from '../src/lib/schemas/validate';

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
	const alternative = page.getByText('Pakai agent lain (Codex / Antigravity)', { exact: true });
	await expect(page.getByTestId('agent-line')).toBeHidden();
	await alternative.click();
	await expect(page.getByTestId('agent-line')).toBeVisible();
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
