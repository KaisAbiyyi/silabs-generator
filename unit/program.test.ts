import { describe, expect, test } from 'bun:test';
import {
	bathSuggestion, bedroomRange, computeBudget, makeRoom, MAX_ADJACENCY_CARDS, prefillRooms, setDimensions,
	shrinkSuggestions, triggeredRules, canIncrement, buildProgram, type RoomEntry, type SiteBudgetInput
} from '../src/lib/onboarding/program';
import { validate } from '../src/lib/schemas/validate';
import { buildProfile } from '../src/lib/onboarding/signals';
import type { Answers } from '../src/lib/onboarding/questions';

const A = (value: unknown) => ({ status: 'answered' as const, value });
const H = (o: Record<string, number | boolean> = {}) => ({ adults: 2, toddlers: 0, schoolAge: 0, teens: 0, elderly: 0, liveInHelper: 0, pets: false, ...o });
const profile = (answers: Answers) => buildProfile('b-20261209-101010-abcd', 'quick', answers, '2026-12-09T10:00:00+07:00');
const site = (lot: number, footprint: number): SiteBudgetInput => ({ lotAreaM2: lot, maxFootprintM2: footprint, dependsOnAssumption: false, maxFloorsAnswered: null });

describe('U8 bedroom heuristic', () => {
	test('2 adults, 1 toddler, 1 school → min 2, max 3', () => {
		const r = bedroomRange(H({ toddlers: 1, schoolAge: 1 }) as any, false);
		expect(r.min).toBe(2); expect(r.max).toBe(3); expect(r.prefill).toBe(2);
	});
	test('household skipped → prefill 2, range 1–6', () => {
		expect(bedroomRange(undefined, false)).toEqual({ min: 1, max: 6, prefill: 2 });
		const rooms = prefillRooms(profile({ B1: { status: 'skipped' } }));
		const beds = rooms.filter((r) => r.kind === 'bedroom').reduce((s, r) => s + r.count, 0);
		expect(beds).toBe(2);
	});
	test('guest room raises prefill and max', () => {
		const r = bedroomRange(H() as any, true);
		expect(r).toEqual({ min: 1, max: 2, prefill: 2 });
	});
	test('bedrooms never exceed 6 (stepper stops)', () => {
		let rooms: RoomEntry[] = [makeRoom('kt-utama', 'M', 1, 'user'), makeRoom('kt-lain', 'M', 5, 'user')];
		expect(canIncrement(rooms, 'kt-lain')).toBe(false);
		expect(canIncrement(rooms, 'kamar-art')).toBe(false);
		rooms = [makeRoom('kt-utama', 'M', 1, 'user'), makeRoom('kt-lain', 'M', 4, 'user')];
		expect(canIncrement(rooms, 'kt-lain')).toBe(true);
	});
});

describe('U9 bath heuristic', () => {
	test('4 bedrooms → 2; thresholds', () => {
		expect(bathSuggestion(4, false)).toBe(2);
		expect(bathSuggestion(3, false)).toBe(1);
		expect(bathSuggestion(6, false)).toBe(3);
		expect(bathSuggestion(5, true)).toBe(3);
	});
	test('never > 4 baths in total', () => {
		expect(bathSuggestion(6, true)).toBe(4);
		const rooms = [makeRoom('kamar-mandi', 'S', 3, 'user'), makeRoom('wc-tamu', 'S', 1, 'user')];
		expect(canIncrement(rooms, 'kamar-mandi')).toBe(false);
		expect(canIncrement(rooms, 'wc-tamu')).toBe(false);
	});
});

describe('U10 budget', () => {
	const rooms = [{ ...makeRoom('ruang-keluarga', 'L', 1, 'user'), areaM2: 74 }];
	test('74 m² interior, footprint 65, 1 floor → over by 23.8', () => {
		const b = computeBudget(rooms, 1, site(108, 65));
		expect(b.totalM2).toBe(88.8);
		expect(b.status).toBe('over');
		expect(b.overshootM2).toBe(23.8);
	});
	test('2 floors → ok', () => {
		expect(computeBudget(rooms, 2, site(108, 65)).status).toBe('ok');
	});
	test('outdoor rooms count against the lot', () => {
		const b = computeBudget([...rooms, makeRoom('carport-mobil', 'M', 1, 'user')], 2, site(60, 65));
		expect(b.status).toBe('over');
		expect(b.overshootM2).toBe(14.4); // 44.4 + 30 − 60
	});
	test('site skipped → unchecked, never over', () => {
		const b = computeBudget(rooms, 1, { lotAreaM2: null, maxFootprintM2: null, dependsOnAssumption: false, maxFloorsAnswered: null });
		expect(b.status).toBe('unchecked');
	});
});

describe('U11 suggestions', () => {
	test('≤ 3 suggestions, none on top-2 priority kinds', () => {
		const rooms = [
			makeRoom('kt-utama', 'L', 1, 'user'), makeRoom('kt-lain', 'L', 2, 'user'), makeRoom('ruang-keluarga', 'L', 1, 'user'),
			makeRoom('dapur', 'L', 1, 'user'), makeRoom('ruang-makan', 'L', 1, 'user'), makeRoom('ruang-tamu', 'L', 1, 'user'), makeRoom('gudang', 'L', 1, 'user')
		];
		const s = shrinkSuggestions(rooms, { 'kamar-tidur-luas': 5, 'ruang-keluarga-luas': 4, 'dapur-nyaman': 1, 'taman-hijau': 0, parkir: 0, 'ruang-kerja': 0 });
		expect(s.length).toBeLessThanOrEqual(3);
		expect(s.length).toBeGreaterThan(0);
		for (const x of s) expect(['bedroom', 'living']).not.toContain(rooms.find((r) => r.roomId === x.roomId)!.kind);
		expect(s[0].text).toMatch(/^Kecilkan .+ ke [SM] \(−[\d,]+ m²\)$/);
	});
});

describe('U12 adjacency', () => {
	test('kitchenMode=wet+dry → dapur-kotor rule present', () => {
		const p = profile({ C2: A('masak-besar') });
		expect(triggeredRules(p, prefillRooms(p)).some((r) => r.a === 'dapur-kotor')).toBe(true);
		expect(triggeredRules(profile({ C2: A('masak-sederhana') }), []).some((r) => r.a === 'dapur-kotor')).toBe(false);
	});
	test('≤ 5 cards shown, all triggered rules saved', () => {
		const p = profile({
			C2: A('masak-besar'), D2: A(1), D4: A(['yang-kerja-dari-rumah']), B1: A(H({ elderly: 1 })),
			F1: A(['ruang-usaha-toko', 'ruang-ibadah'])
		});
		const rooms = prefillRooms(p);
		const all = triggeredRules(p, rooms);
		expect(all.length).toBeGreaterThan(MAX_ADJACENCY_CARDS);
		expect(all.slice(0, MAX_ADJACENCY_CARDS).length).toBe(5);
		const doc = buildProgram('b-20261209-101010-abcd', 1, rooms, p, site(200, 120), { 'dapur-makan': false }, '2026-12-09T10:00:00+07:00');
		expect(doc.adjacency.length).toBe(all.length);
		expect(doc.adjacency.find((a) => a.ruleId === 'dapur-makan')!.confirmed).toBe(false);
	});
});

describe('T3 room-program-v2 and setDimensions', () => {
	test('setDimensions(4, 4.5) sets area 18, size custom, source user, without mutating input', () => {
		const orig = makeRoom('ruang-keluarga', 'M', 1, 'suggested');
		const next = setDimensions(orig, { widthM: 4, depthM: 4.5 });
		expect(orig.size).toBe('M');
		expect(orig.dimensionsM).toBeUndefined();
		expect(next.size).toBe('custom');
		expect(next.areaM2).toBe(18);
		expect(next.dimensionsM).toEqual({ widthM: 4, depthM: 4.5 });
		expect(next.source).toBe('user');
	});

	test('setDimensions(null) restores catalogue size and removes dimensionsM', () => {
		const custom = setDimensions(makeRoom('ruang-keluarga', 'L', 1, 'suggested'), { widthM: 4, depthM: 4.5 });
		const restored = setDimensions(custom, null);
		expect(restored.size).toBe('M');
		expect(restored.areaM2).toBe(12);
		expect(restored.source).toBe('user');
		expect('dimensionsM' in restored).toBe(false);

		const wcCustom = setDimensions(makeRoom('wc-tamu', 'S', 1, 'suggested'), { widthM: 1.5, depthM: 1.5 });
		const wcRestored = setDimensions(wcCustom, null);
		expect(wcRestored.size).toBe('S');
		expect(wcRestored.areaM2).toBe(1.5);
		expect('dimensionsM' in wcRestored).toBe(false);
	});

	test('buildProgram emits room-program-v2 and shrinkSuggestions skips custom rooms', () => {
		const custom = setDimensions(makeRoom('ruang-keluarga', 'L', 1, 'user'), { widthM: 5, depthM: 5 });
		const std = makeRoom('gudang', 'L', 1, 'user');
		const doc = buildProgram('b-20261209-101010-abcd', 1, [custom, std], null, site(200, 120), {}, '2026-12-09T10:00:00+07:00');
		expect(doc.schemaVersion).toBe('room-program-v2');
		expect(validate('room-program-v2', doc).ok).toBe(true);
		const sug = shrinkSuggestions([custom, std], undefined);
		expect(sug.every((s) => s.roomId !== 'ruang-keluarga')).toBe(true);
	});
});
