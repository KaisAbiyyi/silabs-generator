import { describe, expect, test } from 'bun:test';
import { buildSummary } from '../src/lib/onboarding/summary';
import { SECTION_TITLES } from '../src/lib/onboarding/designBrief';
import { personaDocuments, type Persona } from '../src/lib/onboarding/personas';
import { buildSkippedSite } from '../src/lib/onboarding/site';
import fixture from '../fixtures/personas/demo-keluarga-muda.json';

const { profile, site, program, story } = personaDocuments(fixture as Persona, 'b-20261209-100000-aaaa', '2026-12-09T10:00:00+07:00');

describe('D13 summary sections', () => {
	const items = buildSummary(profile, site, program, story);
	test('one rating per brief section, with exact stable IDs', () => {
		expect(items.map((i) => i.itemId)).toEqual(SECTION_TITLES.map((_, i) => `sec-${i + 1}`));
		for (const item of items) {
			expect(item.rating).toBeNull();
			expect(item.correction).toBe('');
		}
	});
	test('site carries assumption flags and indicative risk label', () => {
		expect(items[3].assumption).toBe(site.status === 'answered' && site.derived.maxFootprintM2.dependsOnAssumption);
		expect(items[3].text).toContain('indikatif, bukan kajian risiko resmi');
	});
	test('program totals and warnings retained', () => {
		expect(items[4].text).toContain('sirkulasi');
		for (const w of program.warnings) expect(items[4].text).toContain(w.detail);
	});
	test('skipped stages retain empty-state sections and unknowns', () => {
		expect(buildSummary(profile, buildSkippedSite('x'), program)[3].text).toContain('Lahan belum diketahui');
		expect(buildSummary(null, null, null)).toHaveLength(9);
	});
});
