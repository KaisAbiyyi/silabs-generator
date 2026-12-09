import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { BRIEF_ROOT, createBrief, exists, gotoReady } from './helpers';
import { personaDocuments } from '../src/lib/onboarding/personas';

const AT = '2026-12-09T10:00:00+07:00';

test('E5 delete the active brief: directory and active.json gone, other brief untouched', async ({ page, request }) => {
	const ids: string[] = [];
	for (let i = 0; i < 2; i++) {
		const { brief, persona } = await createBrief(request, 'demo-pensiun');
		const docs = personaDocuments(persona, brief.briefId, AT);
		for (const part of ['profile', 'site', 'program', 'summary'] as const) {
			expect((await request.put(`/api/brief/${brief.briefId}/${part}`, { data: docs[part] })).status()).toBe(204);
		}
		ids.push(brief.briefId);
	}
	const [keep, victim] = ids;
	expect((await request.post(`/api/brief/${victim}/activate`)).status()).toBe(200);
	expect(exists('active.json')).toBe(true);

	await gotoReady(page, '/');
	page.once('dialog', (d) => { expect(d.message()).toBe('Hapus semua jawaban brief ini dari komputer?'); return d.accept(); });
	await page.locator(`[data-brief="${victim}"]`).getByRole('button', { name: 'Hapus brief' }).click();
	await expect(page.locator(`[data-brief="${victim}"]`)).toHaveCount(0);

	expect(exists(victim)).toBe(false);
	expect(fs.existsSync(path.join(BRIEF_ROOT, 'active.json'))).toBe(false);
	expect(exists(keep, 'brief-summary.json')).toBe(true);
	await expect(page.locator(`[data-brief="${keep}"]`)).toHaveCount(1);
});
