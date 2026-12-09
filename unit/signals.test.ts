import { describe, expect, test } from 'bun:test';
import { deriveSignals } from '../src/lib/onboarding/signals';
import type { Answers } from '../src/lib/onboarding/questions';

const A = (value: unknown) => ({ status: 'answered' as const, value });
const S = { status: 'skipped' as const };
const H = (o: Partial<Record<string, number | boolean>> = {}) => ({ adults: 2, toddlers: 0, schoolAge: 0, teens: 0, elderly: 0, liveInHelper: 0, pets: false, ...o });
const sig = (answers: Answers, id: string) => deriveSignals(answers).find((s) => s.id === id);

describe('U6 every rule in the C-Q1 table', () => {
	const cases: [string, Answers, string, unknown, string, boolean][] = [
		['projectGoal', { A1: A('rumah-masa-pensiun') }, 'projectGoal', 'rumah-masa-pensiun', 'preference', false],
		['atmosphereWords', { A2: A(['tenang', 'hijau']) }, 'atmosphereWords', ['tenang', 'hijau'], 'preference', false],
		['household', { B1: A(H()) }, 'household', H(), 'fact', false],
		['futureChanges', { B2: A(['tambah-anak']) }, 'futureChanges', ['tambah-anak'], 'fact', false],
		['growthStrategy expand', { B2: A(['orang-tua-ikut-tinggal']) }, 'growthStrategy', 'expand', 'preference', true],
		['growthStrategy none', { B2: A(['tidak-ada-perubahan']) }, 'growthStrategy', 'none', 'preference', true],
		['stepFreeNeed', { B3: A('ya') }, 'stepFreeNeed', true, 'hard-constraint', false],
		['groundFloorBedroomPreferred', { B1: A(H({ elderly: 1 })) }, 'groundFloorBedroomPreferred', true, 'preference', true],
		['daytimeOccupancy', { C1: A('kosong') }, 'daytimeOccupancy', 'kosong', 'fact', false],
		['needsWorkRoom C1', { C1: A('wfh-setiap-hari') }, 'needsWorkRoom', true, 'preference', true],
		['needsWorkRoom B2', { B2: A(['mulai-kerja-dari-rumah']) }, 'needsWorkRoom', true, 'preference', true],
		['kitchenMode compact', { C2: A('jarang-beli') }, 'kitchenMode', 'compact', 'preference', true],
		['kitchenMode single', { C2: A('masak-sederhana') }, 'kitchenMode', 'single', 'preference', true],
		['kitchenMode wet+dry', { C2: A('masak-besar') }, 'kitchenMode', 'wet+dry', 'preference', true],
		['diningMode', { C3: A('lesehan') }, 'diningMode', 'lesehan', 'preference', false],
		['socialHeart', { C4: A('teras-atau-taman') }, 'socialHeart', 'teras-atau-taman', 'preference', false],
		['needsFormalLiving', { D1: A({ 'tamu-formal': 'tiap-minggu', 'kerabat-menginap': 'jarang', 'kumpul-besar': 'jarang' }) }, 'needsFormalLiving', true, 'preference', true],
		['needsGuestRoom', { D1: A({ 'tamu-formal': 'jarang', 'kerabat-menginap': 'sebulan-sekali', 'kumpul-besar': 'jarang' }) }, 'needsGuestRoom', true, 'preference', true],
		['hostsLargeGatherings', { D1: A({ 'tamu-formal': 'jarang', 'kerabat-menginap': 'jarang', 'kumpul-besar': 'sebulan-sekali' }) }, 'hostsLargeGatherings', true, 'preference', true],
		['privacyGradient', { D2: A(2) }, 'privacyGradient', 0.25, 'preference', false],
		['openness', { D3: A(5) }, 'openness', 1, 'preference', false],
		['quietZones', { D4: A(['anak-belajar']) }, 'quietZones', ['anak-belajar'], 'preference', false],
		['prospectVsRefuge', { E1: A({ pair1: 'teduh-akrab' }) }, 'prospectVsRefuge', 'teduh-akrab', 'preference', false],
		['openingPreference', { E1: A({ pair1: 'teduh-akrab', pair2: 'banyak-bukaan-ke-taman' }) }, 'openingPreference', 'banyak-bukaan-ke-taman', 'preference', false],
		['ceilingPreference', { E1: A({ pair1: 'teduh-akrab', pair3: 'plafon-tinggi' }) }, 'ceilingPreference', 'plafon-tinggi', 'preference', false],
		['coolingPreference', { E2: A(1) }, 'coolingPreference', 0, 'preference', false],
		['viewPreference', { E3: A('taman-tanaman') }, 'viewPreference', 'taman-tanaman', 'preference', false],
		['specialSpaces', { F1: A(['gudang']) }, 'specialSpaces', ['gudang'], 'preference', false],
		['priorities', { F2: A({ 'kamar-tidur-luas': 10, 'ruang-keluarga-luas': 0, 'dapur-nyaman': 0, 'taman-hijau': 0, parkir: 0, 'ruang-kerja': 0 }) }, 'priorities', { 'kamar-tidur-luas': 10, 'ruang-keluarga-luas': 0, 'dapur-nyaman': 0, 'taman-hijau': 0, parkir: 0, 'ruang-kerja': 0 }, 'preference', false]
	];
	for (const [name, answers, id, value, kind, interp] of cases) {
		test(name, () => {
			const s = sig(answers, id);
			expect(s).toBeDefined();
			expect(s!.value).toEqual(value);
			expect(s!.kind).toBe(kind as any);
			expect(s!.interpretation).toBe(interp);
			expect(s!.summaryText.length).toBeGreaterThan(0);
		});
	}
	test('skipped source → signal absent', () => {
		const all = { A1: S, A2: S, B1: S, B2: S, B3: S, C1: S, C2: S, C3: S, C4: S, D1: S, D2: S, D3: S, D4: S, E1: S, E2: S, E3: S, F1: S, F2: S, F3: S } as Answers;
		expect(deriveSignals(all)).toEqual([]);
		expect(deriveSignals({})).toEqual([]);
	});
});

describe('U7 B3 ya', () => {
	test('stepFreeNeed is a hard constraint and replaces the elderly preference', () => {
		const s = deriveSignals({ B1: A(H({ elderly: 1 })), B3: A('ya') });
		expect(s.find((x) => x.id === 'stepFreeNeed')!.kind).toBe('hard-constraint');
		expect(s.find((x) => x.id === 'groundFloorBedroomPreferred')).toBeUndefined();
	});
	test('elderly without B3 → only a preference, no hard constraint', () => {
		const s = deriveSignals({ B1: A(H({ elderly: 1 })), B3: S });
		expect(s.find((x) => x.id === 'stepFreeNeed')).toBeUndefined();
		expect(s.find((x) => x.id === 'groundFloorBedroomPreferred')!.kind).toBe('preference');
	});
});
