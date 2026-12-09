// Stage 3 pure logic (plan C-PRG, D13). Catalogue = research tahap 3 §2.2 table (normative). No I/O.
import { APP, DATA_CLASS } from './meta';
import { signalOf, type OccupantProfile } from './signals';
import type { Household } from './questions';

export type Size = 'S' | 'M' | 'L';
export type Kind = 'living' | 'bedroom' | 'bath' | 'hall' | 'kitchen' | 'other';
export interface RoomDef {
	id: string; label: string; kind: Kind; sizes: Partial<Record<Size, number>>;
	indoor: boolean; indoorToggle?: boolean; pickable: boolean; maxCount: number; note?: string;
}

export const CATALOGUE: RoomDef[] = [
	{ id: 'kt-utama', label: 'Kamar tidur utama', kind: 'bedroom', sizes: { S: 9, M: 12, L: 16 }, indoor: true, pickable: true, maxCount: 1 },
	{ id: 'kt-lain', label: 'Kamar tidur lain', kind: 'bedroom', sizes: { S: 7.5, M: 9, L: 12 }, indoor: true, pickable: true, maxCount: 6, note: 'S di bawah 3×3 m (kecil)' },
	{ id: 'kamar-art', label: 'Kamar ART', kind: 'bedroom', sizes: { S: 6, M: 7.5 }, indoor: true, pickable: true, maxCount: 6 },
	{ id: 'kamar-mandi', label: 'Kamar mandi', kind: 'bath', sizes: { S: 2.4, M: 3, L: 4.5 }, indoor: true, pickable: true, maxCount: 4 },
	{ id: 'wc-tamu', label: 'WC tamu', kind: 'bath', sizes: { S: 1.5 }, indoor: true, pickable: true, maxCount: 4 },
	{ id: 'ruang-tamu', label: 'Ruang tamu', kind: 'living', sizes: { S: 6, M: 9, L: 12 }, indoor: true, pickable: true, maxCount: 1 },
	{ id: 'ruang-keluarga', label: 'Ruang keluarga', kind: 'living', sizes: { S: 9, M: 12, L: 18 }, indoor: true, pickable: true, maxCount: 1 },
	{ id: 'ruang-makan', label: 'Ruang makan', kind: 'other', sizes: { S: 6, M: 9, L: 12 }, indoor: true, pickable: true, maxCount: 1 },
	{ id: 'dapur', label: 'Dapur / dapur bersih', kind: 'kitchen', sizes: { S: 4.5, M: 6, L: 9 }, indoor: true, pickable: true, maxCount: 1 },
	{ id: 'dapur-kotor', label: 'Dapur kotor', kind: 'kitchen', sizes: { S: 3, M: 4.5, L: 6 }, indoor: true, pickable: true, maxCount: 1 },
	{ id: 'ruang-kerja', label: 'Ruang kerja', kind: 'other', sizes: { S: 4.5, M: 6, L: 9 }, indoor: true, pickable: true, maxCount: 3 },
	{ id: 'ruang-ibadah', label: 'Ruang ibadah', kind: 'other', sizes: { S: 2.4, M: 4, L: 6 }, indoor: true, pickable: true, maxCount: 1 },
	{ id: 'ruang-cuci', label: 'Ruang cuci/jemur', kind: 'other', sizes: { S: 3, M: 4.5, L: 6 }, indoor: false, indoorToggle: true, pickable: true, maxCount: 1 },
	{ id: 'gudang', label: 'Gudang', kind: 'other', sizes: { S: 2, M: 3, L: 4.5 }, indoor: true, pickable: true, maxCount: 2 },
	{ id: 'ruang-usaha', label: 'Ruang usaha/toko', kind: 'other', sizes: { S: 6, M: 9, L: 15 }, indoor: true, pickable: true, maxCount: 1 },
	{ id: 'teras', label: 'Teras', kind: 'other', sizes: { S: 3, M: 6, L: 9 }, indoor: false, pickable: true, maxCount: 2 },
	{ id: 'carport-motor', label: 'Carport motor', kind: 'other', sizes: { S: 3 }, indoor: false, pickable: true, maxCount: 3 },
	{ id: 'carport-mobil', label: 'Carport mobil', kind: 'other', sizes: { S: 15, M: 30 }, indoor: false, pickable: true, maxCount: 1 },
	{ id: 'tangga', label: 'Tangga', kind: 'hall', sizes: { S: 6 }, indoor: true, pickable: false, maxCount: 1, note: 'otomatis bila 2 lantai' }
];
export const CIRCULATION = 0.2;
export const MAX_BEDROOMS = 6;
export const MAX_BATHS = 4;
const SIZES: Size[] = ['S', 'M', 'L'];

export function def(id: string): RoomDef {
	const d = CATALOGUE.find((r) => r.id === id);
	if (!d) throw new Error(`unknown room ${id}`);
	return d;
}

export interface RoomDimensions { widthM: number; depthM: number }

export interface RoomEntry {
	roomId: string; kind: Kind; label: string; size: Size | 'custom'; areaM2: number; count: number;
	indoor: boolean; floor: 1 | null; source: string; atmosphere: string[];
	dimensionsM?: RoomDimensions;
	ensuite?: boolean; assumption?: boolean;
}

export function makeRoom(id: string, size: Size, count: number, source: string): RoomEntry {
	const d = def(id);
	const s = d.sizes[size] !== undefined ? size : (SIZES.find((x) => d.sizes[x] !== undefined) as Size);
	return { roomId: id, kind: d.kind, label: d.label, size: s, areaM2: d.sizes[s]!, count, indoor: d.indoor, floor: null, source, atmosphere: [], ...(id === 'kt-utama' ? { ensuite: false } : {}) };
}

/** Set exact dimensions (size → 'custom', areaM2 → round1(w * d)) or clear back to catalogue size 'M' (or first defined). Pure. */
export function setDimensions(room: RoomEntry, d: RoomDimensions | null): RoomEntry {
	if (d === null) {
		const { dimensionsM: _omit, ...rest } = room;
		const fresh = makeRoom(room.roomId, 'M', room.count, 'user');
		return { ...rest, size: fresh.size, areaM2: fresh.areaM2, source: 'user' };
	}
	return {
		...room,
		size: 'custom',
		areaM2: Math.round(d.widthM * d.depthM * 10) / 10,
		dimensionsM: { widthM: d.widthM, depthM: d.depthM },
		source: 'user'
	};
}

// ---------- Heuristics ----------
export interface BedroomRange { min: number; max: number; prefill: number }
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function householdOf(profile: OccupantProfile | null | undefined): Household | undefined {
	return signalOf(profile, 'household') as Household | undefined;
}

export function bedroomRange(h: Household | undefined, needsGuestRoom: boolean): BedroomRange {
	if (!h) return { min: 1, max: 6, prefill: 2 };
	const children = h.toddlers + h.schoolAge + h.teens;
	const min = clamp((h.adults >= 1 ? 1 : 0) + Math.max(0, h.adults - 2) + Math.ceil(children / 2) + Math.ceil(h.elderly / 2), 0, 6);
	const max = clamp(min + Math.floor(children / 2) + (needsGuestRoom ? 1 : 0), 0, 6);
	const prefill = Math.min(clamp(min + (needsGuestRoom ? 1 : 0), 0, 6), max);
	return { min, max, prefill };
}

export function bathSuggestion(bedroomsExclArt: number, ensuite: boolean): number {
	const base = bedroomsExclArt <= 3 ? 1 : bedroomsExclArt <= 5 ? 2 : 3;
	return Math.min(MAX_BATHS, base + (ensuite ? 1 : 0));
}

export function countOf(rooms: RoomEntry[], id: string): number {
	return rooms.filter((r) => r.roomId === id).reduce((s, r) => s + r.count, 0);
}
export function bedroomsExclArt(rooms: RoomEntry[]): number {
	return countOf(rooms, 'kt-utama') + countOf(rooms, 'kt-lain');
}
export function bedroomsTotal(rooms: RoomEntry[]): number {
	return bedroomsExclArt(rooms) + countOf(rooms, 'kamar-art');
}
export function bathsTotal(rooms: RoomEntry[]): number {
	return countOf(rooms, 'kamar-mandi') + countOf(rooms, 'wc-tamu');
}

/** May the stepper raise this room by one? (B1 hard limits.) */
export function canIncrement(rooms: RoomEntry[], id: string): boolean {
	const d = def(id);
	if (countOf(rooms, id) >= d.maxCount) return false;
	if (d.kind === 'bedroom' && bedroomsTotal(rooms) >= MAX_BEDROOMS) return false;
	if (d.kind === 'bath' && bathsTotal(rooms) >= MAX_BATHS) return false;
	return true;
}

const SPECIAL_TO_ROOM: Record<string, string | null> = {
	'ruang-ibadah': 'ruang-ibadah', 'area-jemur': 'ruang-cuci', gudang: 'gudang', 'ruang-usaha-toko': 'ruang-usaha',
	'ruang-hobi': null, 'kamar-tamu': 'kt-lain', 'kamar-art': 'kamar-art', 'parkir-motor': 'carport-motor', 'parkir-mobil': 'carport-mobil'
};

export function prefillRooms(profile: OccupantProfile | null | undefined): RoomEntry[] {
	const sig = (id: string) => signalOf(profile, id);
	const h = householdOf(profile);
	const special = (sig('specialSpaces') as string[] | undefined) ?? [];
	const needsGuest = sig('needsGuestRoom') === true || special.includes('kamar-tamu');
	const range = bedroomRange(h, sig('needsGuestRoom') === true);
	let beds = range.prefill;
	if (special.includes('kamar-tamu') && sig('needsGuestRoom') !== true) beds = Math.min(6, beds + 1);
	const rooms: RoomEntry[] = [];
	const bedSource = h ? 'signal:household' : 'suggested';
	if (beds >= 1) rooms.push(makeRoom('kt-utama', 'M', 1, bedSource));
	if (beds >= 2) rooms.push(makeRoom('kt-lain', 'M', beds - 1, needsGuest ? 'signal:needsGuestRoom' : bedSource));
	const helpers = h?.liveInHelper ?? 0;
	const art = Math.min(helpers > 0 || special.includes('kamar-art') ? Math.max(1, helpers) : 0, MAX_BEDROOMS - beds);
	if (art > 0) rooms.push(makeRoom('kamar-art', 'S', art, helpers > 0 ? 'signal:household' : 'signal:specialSpaces'));
	rooms.push(makeRoom('kamar-mandi', 'S', bathSuggestion(beds, false), 'suggested'));
	if (sig('needsFormalLiving') === true) rooms.push(makeRoom('wc-tamu', 'S', 1, 'signal:needsFormalLiving'));
	if (sig('needsFormalLiving') === true) rooms.push(makeRoom('ruang-tamu', 'S', 1, 'signal:needsFormalLiving'));
	rooms.push(makeRoom('ruang-keluarga', 'M', 1, 'suggested'));
	const dining = sig('diningMode') as string | undefined;
	if (dining !== 'depan-tv' && dining !== 'lesehan') rooms.push(makeRoom('ruang-makan', 'S', 1, dining ? 'signal:diningMode' : 'suggested'));
	rooms.push(makeRoom('dapur', 'M', 1, 'suggested'));
	if (sig('kitchenMode') === 'wet+dry') rooms.push(makeRoom('dapur-kotor', 'S', 1, 'signal:kitchenMode'));
	if (sig('needsWorkRoom') === true) rooms.push(makeRoom('ruang-kerja', 'S', 1, 'signal:needsWorkRoom'));
	for (const s of special) {
		const id = SPECIAL_TO_ROOM[s];
		if (!id || id === 'kt-lain' || id === 'kamar-art') continue;
		if (rooms.some((r) => r.roomId === id)) continue;
		rooms.push(makeRoom(id, 'S', 1, 'signal:specialSpaces'));
	}
	rooms.push(makeRoom('teras', 'S', 1, 'suggested'));
	return rooms;
}

/** Floors=2 adds Tangga (hall, 6 m², assumption); floors=1 removes it. */
export function withStairs(rooms: RoomEntry[], floors: 1 | 2): RoomEntry[] {
	const rest = rooms.filter((r) => r.roomId !== 'tangga');
	if (floors === 2) rest.push({ ...makeRoom('tangga', 'S', 1, 'suggested'), assumption: true });
	return rest;
}

// ---------- Budget ----------
export interface SiteBudgetInput { lotAreaM2: number | null; maxFootprintM2: number | null; dependsOnAssumption: boolean; maxFloorsAnswered: number | null }

export function siteBudgetInput(site: any): SiteBudgetInput {
	if (!site || site.status !== 'answered') return { lotAreaM2: null, maxFootprintM2: null, dependsOnAssumption: false, maxFloorsAnswered: null };
	const mf = site.rules?.maxFloors;
	return {
		lotAreaM2: site.derived?.areaM2?.value ?? null,
		maxFootprintM2: site.derived?.maxFootprintM2?.value ?? null,
		dependsOnAssumption: site.derived?.maxFootprintM2?.dependsOnAssumption === true,
		maxFloorsAnswered: mf?.status === 'answered' ? mf.value : null
	};
}

const r1 = (v: number) => Math.round(v * 10) / 10;

export interface Budget {
	status: 'ok' | 'over' | 'unchecked';
	interiorM2: number; circulationM2: number; totalM2: number; outdoorM2: number; groundFootprintM2: number;
	maxFloorAreaM2: number | null; lotAreaM2: number | null; overshootM2: number | null; dependsOnAssumption: boolean;
}

export function computeBudget(rooms: RoomEntry[], floors: 1 | 2, site: SiteBudgetInput): Budget {
	const interior = rooms.filter((r) => r.indoor).reduce((s, r) => s + r.areaM2 * r.count, 0);
	const outdoor = rooms.filter((r) => !r.indoor).reduce((s, r) => s + r.areaM2 * r.count, 0);
	const circulation = CIRCULATION * interior;
	const total = interior + circulation;
	const ground = total / floors;
	const base = { interiorM2: r1(interior), circulationM2: r1(circulation), totalM2: r1(total), outdoorM2: r1(outdoor), groundFootprintM2: r1(ground) };
	if (site.maxFootprintM2 === null || site.lotAreaM2 === null) {
		return { status: 'unchecked', ...base, maxFloorAreaM2: null, lotAreaM2: null, overshootM2: null, dependsOnAssumption: false };
	}
	const maxFloorArea = site.maxFootprintM2 * floors;
	const over1 = total - maxFloorArea;
	const over2 = ground + outdoor - site.lotAreaM2;
	const overshoot = Math.max(over1, over2);
	return {
		status: overshoot > 1e-9 ? 'over' : 'ok', ...base,
		maxFloorAreaM2: r1(maxFloorArea), lotAreaM2: r1(site.lotAreaM2), overshootM2: overshoot > 1e-9 ? r1(overshoot) : null,
		dependsOnAssumption: site.dependsOnAssumption
	};
}

const PRIORITY_EXCLUDES: Record<string, { kinds?: Kind[]; rooms?: string[] }> = {
	'kamar-tidur-luas': { kinds: ['bedroom'] },
	'ruang-keluarga-luas': { kinds: ['living'] },
	'dapur-nyaman': { kinds: ['kitchen'] },
	'ruang-kerja': { rooms: ['ruang-kerja'] },
	parkir: { rooms: ['carport-motor', 'carport-mobil'] },
	'taman-hijau': { rooms: ['teras'] }
};
const PRIORITY_ORDER = ['kamar-tidur-luas', 'ruang-keluarga-luas', 'dapur-nyaman', 'taman-hijau', 'parkir', 'ruang-kerja'];

export function topPriorities(priorities: Record<string, number> | undefined): string[] {
	if (!priorities) return [];
	return PRIORITY_ORDER.filter((k) => (priorities[k] ?? 0) > 0)
		.sort((a, b) => (priorities[b] - priorities[a]) || (PRIORITY_ORDER.indexOf(a) - PRIORITY_ORDER.indexOf(b)))
		.slice(0, 2);
}

export interface Suggestion { roomId: string; label: string; toSize: Size; deltaM2: number; text: string }
export function shrinkSuggestions(rooms: RoomEntry[], priorities: Record<string, number> | undefined): Suggestion[] {
	const top = topPriorities(priorities);
	const excluded = (r: RoomEntry) => top.some((p) => {
		const e = PRIORITY_EXCLUDES[p];
		return (e.kinds ?? []).includes(r.kind) || (e.rooms ?? []).includes(r.roomId);
	});
	const out: Suggestion[] = [];
	for (const r of rooms.filter((x) => x.count > 0 && x.roomId !== 'tangga').sort((a, b) => b.areaM2 - a.areaM2)) {
		if (excluded(r) || r.size === 'custom') continue;
		const d = def(r.roomId);
		const idx = SIZES.indexOf(r.size);
		const smaller = SIZES.slice(0, idx).reverse().find((s) => d.sizes[s] !== undefined);
		if (!smaller) continue;
		const delta = r1((r.areaM2 - d.sizes[smaller]!) * r.count);
		out.push({ roomId: r.roomId, label: r.label, toSize: smaller, deltaM2: delta, text: `Kecilkan ${r.label} ke ${smaller} (−${delta.toLocaleString('id-ID')} m²)` });
		if (out.length === 3) break;
	}
	return out;
}

export function overshootMessage(b: Budget): string | null {
	return b.status === 'over' && b.overshootM2 !== null ? `Kelebihan ${b.overshootM2.toLocaleString('id-ID')} m²` : null;
}

/** "Coba 2 lantai": 1 floor fails but 2 floors pass. */
export function suggestTwoFloors(rooms: RoomEntry[], site: SiteBudgetInput): boolean {
	if (site.maxFloorsAnswered === 1) return false;
	return computeBudget(withStairs(rooms, 1), 1, site).status === 'over' && computeBudget(withStairs(rooms, 2), 2, site).status === 'ok';
}

// ---------- Warnings ----------
export interface Warning { code: 'BEDROOMS_OUTSIDE_SUGGESTION' | 'NO_BATHROOM' | 'AREA_BELOW_MINIMUM' | 'AREA_COMFORTABLE'; severity: 'warning' | 'info'; detail: string }

export function persons(h: Household | undefined): number | null {
	if (!h) return null;
	return h.adults + h.toddlers + h.schoolAge + h.teens + h.elderly + h.liveInHelper;
}

export function warningsFor(rooms: RoomEntry[], budget: Budget, profile: OccupantProfile | null | undefined): Warning[] {
	const h = householdOf(profile);
	const range = bedroomRange(h, signalOf(profile, 'needsGuestRoom') === true);
	const out: Warning[] = [];
	const beds = bedroomsExclArt(rooms);
	if (beds < range.min || beds > range.max) out.push({ code: 'BEDROOMS_OUTSIDE_SUGGESTION', severity: 'warning', detail: `${beds} kamar tidur, saran ${range.min}–${range.max}.` });
	if (bathsTotal(rooms) === 0) out.push({ code: 'NO_BATHROOM', severity: 'warning', detail: 'Belum ada kamar mandi.' });
	const p = persons(h);
	if (p && p > 0) {
		const per = budget.totalM2 / p;
		const perText = `${budget.totalM2.toLocaleString('id-ID')} m² untuk ${p} orang (${r1(per).toLocaleString('id-ID')} m²/orang)`;
		if (budget.totalM2 < 9 * p) out.push({ code: 'AREA_BELOW_MINIMUM', severity: 'warning', detail: `${perText} — di bawah minimum 9 m²/orang.` });
		else if (budget.totalM2 >= 11.9 * p) out.push({ code: 'AREA_COMFORTABLE', severity: 'info', detail: `${perText} — nyaman (≥ 11,9 m²/orang).` });
	}
	return out;
}

// ---------- Hard constraints ----------
export interface HardConstraint { code: 'GROUND_FLOOR_BEDROOM' | 'GROUND_FLOOR_BATH'; from: string }
export function hardConstraintsFor(profile: OccupantProfile | null | undefined): HardConstraint[] {
	if (signalOf(profile, 'stepFreeNeed') !== true) return [];
	return [
		{ code: 'GROUND_FLOOR_BEDROOM', from: 'occupant-profile.stepFreeNeed' },
		{ code: 'GROUND_FLOOR_BATH', from: 'occupant-profile.stepFreeNeed' }
	];
}
/** Rooms bound by a hard constraint get floor 1; all others floor null (agent decides). */
export function applyFloors(rooms: RoomEntry[], hc: HardConstraint[]): RoomEntry[] {
	const needBed = hc.some((h) => h.code === 'GROUND_FLOOR_BEDROOM');
	const needBath = hc.some((h) => h.code === 'GROUND_FLOOR_BATH');
	const bedId = countOf(rooms, 'kt-utama') > 0 ? 'kt-utama' : 'kt-lain';
	return rooms.map((r) => ({ ...r, floor: (needBed && r.roomId === bedId) || (needBath && r.roomId === 'kamar-mandi') ? 1 : null }));
}

// ---------- Adjacency ----------
export type Level = 'must-adjacent' | 'prefer-near' | 'prefer-far';
export interface AdjacencyRule { ruleId: string; a: string; b: string; aLabel: string; bLabel: string; level: Level; trigger: string }
export interface Adjacency extends AdjacencyRule { source: 'rule'; confirmed: boolean }

export const ADJACENCY_RULES: (AdjacencyRule & { when: (p: OccupantProfile | null | undefined, rooms: RoomEntry[]) => boolean })[] = [
	{ ruleId: 'dapur-makan', a: 'dapur', b: 'ruang-makan', aLabel: 'Dapur', bLabel: 'ruang makan', level: 'must-adjacent', trigger: 'selalu', when: () => true },
	{ ruleId: 'dapur-kotor-servis', a: 'dapur-kotor', b: 'ruang-cuci', aLabel: 'Dapur kotor', bLabel: 'area cuci/jemur/servis', level: 'prefer-near', trigger: 'kitchenMode = wet+dry', when: (p) => signalOf(p, 'kitchenMode') === 'wet+dry' },
	{ ruleId: 'tamu-kamar', a: 'ruang-tamu', b: 'kamar-tidur', aLabel: 'Ruang tamu', bLabel: 'kamar tidur', level: 'prefer-far', trigger: 'privacyGradient rendah (tamu cukup di depan)', when: (p) => { const v = signalOf(p, 'privacyGradient'); return typeof v === 'number' && v <= 0.25; } },
	{ ruleId: 'kerja-keluarga', a: 'ruang-kerja', b: 'ruang-keluarga', aLabel: 'Ruang kerja', bLabel: 'ruang keluarga/tamu', level: 'prefer-far', trigger: 'quietZones berisi WFH', when: (p) => ((signalOf(p, 'quietZones') as string[] | undefined) ?? []).includes('yang-kerja-dari-rumah') },
	{ ruleId: 'lansia-kamar-mandi', a: 'kamar-lansia', b: 'kamar-mandi', aLabel: 'Kamar lansia', bLabel: 'kamar mandi', level: 'must-adjacent', trigger: 'lansia atau stepFreeNeed', when: (p) => (householdOf(p)?.elderly ?? 0) > 0 || signalOf(p, 'stepFreeNeed') === true },
	{ ruleId: 'usaha-pintu-depan', a: 'ruang-usaha', b: 'pintu-depan', aLabel: 'Ruang usaha', bLabel: 'pintu depan', level: 'must-adjacent', trigger: 'ruang usaha dipilih', when: (_p, rooms) => countOf(rooms, 'ruang-usaha') > 0 },
	{ ruleId: 'usaha-kamar', a: 'ruang-usaha', b: 'kamar-tidur', aLabel: 'Ruang usaha', bLabel: 'kamar tidur', level: 'prefer-far', trigger: 'ruang usaha dipilih', when: (_p, rooms) => countOf(rooms, 'ruang-usaha') > 0 },
	{ ruleId: 'ibadah-kamar-mandi', a: 'ruang-ibadah', b: 'kamar-mandi', aLabel: 'Ruang ibadah', bLabel: 'kamar mandi (wudhu)', level: 'prefer-near', trigger: 'ruang ibadah dipilih', when: (_p, rooms) => countOf(rooms, 'ruang-ibadah') > 0 }
];
export const MAX_ADJACENCY_CARDS = 5;

export function triggeredRules(profile: OccupantProfile | null | undefined, rooms: RoomEntry[]): AdjacencyRule[] {
	return ADJACENCY_RULES.filter((r) => r.when(profile, rooms)).map(({ when: _w, ...rest }) => rest);
}
export const LEVEL_LABEL: Record<Level, string> = { 'must-adjacent': 'harus bersebelahan', 'prefer-near': 'sebaiknya dekat', 'prefer-far': 'sebaiknya jauh' };

// ---------- Document ----------
export function buildProgram(
	briefId: string, floors: 1 | 2, roomsIn: RoomEntry[], profile: OccupantProfile | null | undefined, site: SiteBudgetInput,
	confirmations: Record<string, boolean>, completedAt: string
) {
	const hc = hardConstraintsFor(profile);
	const rooms = applyFloors(withStairs(roomsIn, floors), hc).filter((r) => r.count > 0);
	const budget = computeBudget(rooms, floors, site);
	const adjacency: Adjacency[] = triggeredRules(profile, rooms).map((r) => ({ ...r, source: 'rule', confirmed: confirmations[r.ruleId] ?? true }));
	return {
		schemaVersion: 'room-program-v2' as const,
		programId: briefId,
		dataClass: DATA_CLASS,
		floors,
		circulationFactor: { value: CIRCULATION, assumption: true as const },
		rooms,
		adjacency,
		budget,
		warnings: warningsFor(rooms, budget, profile),
		hardConstraints: hc,
		provenance: { app: APP.name, version: APP.version, completedAt }
	};
}
export type RoomProgram = ReturnType<typeof buildProgram>;
