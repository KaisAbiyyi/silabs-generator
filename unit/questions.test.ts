import { describe, expect, test } from 'bun:test';
import { QUESTIONS, quickPath, extraPath, type Answers } from '../src/lib/onboarding/questions';

const hh = (elderly: number): Answers => ({ B1: { status: 'answered', value: { adults: 2, toddlers: 0, schoolAge: 0, teens: 0, elderly, liveInHelper: 0, pets: false } } });

describe('U5 catalogue + quick path', () => {
	test('19 rows with the Inti set from the research table', () => {
		expect(QUESTIONS.length).toBe(19);
		expect(QUESTIONS.filter((q) => q.inti).map((q) => q.id)).toEqual(['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'C4', 'D1', 'D2', 'E1', 'F1', 'F2']);
	});
	test('quick path with elderly = 1 inserts B3 right after B2', () => {
		const p = quickPath(hh(1));
		expect(p.length).toBe(13);
		expect(p[p.indexOf('B2') + 1]).toBe('B3');
	});
	test('quick path with elderly = 0 has no B3', () => {
		expect(quickPath(hh(0))).not.toContain('B3');
		expect(quickPath({})).not.toContain('B3');
	});
	test('no duplicate option slug within a row; slugs are lowercase ASCII', () => {
		for (const q of QUESTIONS) {
			const ids = [...q.options.map((o) => o.id), ...(q.matrixRows ?? []).map((o) => o.id), ...(q.pairs ?? []).flatMap((p) => [p.a.id, p.b.id])];
			expect(new Set(ids).size).toBe(ids.length);
			for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
		}
	});
	test('extra path: remaining rows in catalogue order, F3 last', () => {
		expect(extraPath(hh(0))).toEqual(['B3', 'C3', 'D3', 'D4', 'E1', 'E2', 'E3', 'F3']);
		expect(extraPath(hh(1))).toEqual(['C3', 'D3', 'D4', 'E1', 'E2', 'E3', 'F3']);
	});
});
