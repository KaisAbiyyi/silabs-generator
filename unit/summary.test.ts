import { describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import path from 'node:path';
import { buildSummary } from '../src/lib/onboarding/summary';
import { personaDocuments, type Persona } from '../src/lib/onboarding/personas';
import { buildSkippedSite } from '../src/lib/onboarding/site';

const AT = '2026-12-09T10:00:00+07:00';
const load = (id: string) => JSON.parse(fs.readFileSync(path.join(import.meta.dir, '..', 'fixtures', 'personas', `${id}.json`), 'utf8')) as Persona;

describe('U18 summary items', () => {
	const { profile, site, program } = personaDocuments(load('demo-keluarga-muda'), 'b-20261209-100000-aaaa', AT);
	const items = buildSummary(profile, site, program);

	test('every signal becomes exactly one item with copied flags', () => {
		expect(profile.signals.length).toBeGreaterThan(0);
		for (const s of profile.signals) {
			const hits = items.filter((i) => i.itemId === `s1-${s.id}`);
			expect(hits.length).toBe(1);
			expect(hits[0].text).toBe(s.summaryText);
			expect(hits[0].interpretation).toBe(s.interpretation);
			expect(hits[0].rating).toBeNull();
			expect(hits[0].correction).toBe('');
		}
	});
	test('site facts carry the assumption flags', () => {
		const fp = items.find((i) => i.itemId === 's2-footprint')!;
		expect(fp.assumption).toBe(site.status === 'answered' ? (site as any).derived.maxFootprintM2.dependsOnAssumption : false);
		expect(items.find((i) => i.itemId === 's2-risk')!.text).toContain('indikatif, bukan kajian risiko resmi');
	});
	test('program total and every warning are items', () => {
		expect(items.some((i) => i.itemId === 's3-total')).toBe(true);
		for (const w of program.warnings) expect(items.some((i) => i.itemId === `s3-w-${w.code}`)).toBe(true);
	});
	test('skipped stage contributes no items', () => {
		const none = buildSummary(profile, buildSkippedSite('x'), program);
		expect(none.filter((i) => i.stage === 2)).toEqual([]);
		expect(buildSummary(null, null, null)).toEqual([]);
	});
});
