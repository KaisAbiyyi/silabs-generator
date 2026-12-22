import { describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import path from 'node:path';
import { PERSONA_IDS, personaDocuments, type Persona } from '../src/lib/onboarding/personas';
import { validate } from '../src/lib/schemas/validate';

const AT = '2026-12-09T10:00:00+07:00';
const load = (id: string) => JSON.parse(fs.readFileSync(path.join(import.meta.dir, '..', 'fixtures', 'personas', `${id}.json`), 'utf8')) as Persona;

describe('U19 personas', () => {
	for (const id of PERSONA_IDS) {
		test(`${id} → four valid documents`, () => {
			const p = load(id);
			expect(p.id).toBe(id);
			expect(p.dataClass).toBe('dummy');
			const docs = personaDocuments(p, 'b-20261209-100000-abcd', AT);
			for (const [schema, doc] of [
				['occupant-profile-v1', docs.profile], ['site-context-v1', docs.site],
				['room-program-v2', docs.program], ['brief-summary-v1', docs.summary]
			] as const) {
				const v = validate(schema, doc);
				expect(v.ok, `${id} ${schema}: ${JSON.stringify(v)}`).toBe(true);
			}
			if (docs.story) expect(validate('owner-story-v1', docs.story).ok).toBe(true);
		});
	}
	test('demo-lewati-semua profile has no signals', () => {
		expect(personaDocuments(load('demo-lewati-semua'), 'b-20261209-100000-abcd', AT).profile.signals).toEqual([]);
	});
	test('persona pins are rounded to 3 decimals', () => {
		for (const id of PERSONA_IDS) {
			const s = load(id).site as any;
			if (s.skip) continue;
			expect(Math.round(s.point.lat * 1000) / 1000).toBe(s.point.lat);
			expect(Math.round(s.point.lon * 1000) / 1000).toBe(s.point.lon);
		}
	});
});
