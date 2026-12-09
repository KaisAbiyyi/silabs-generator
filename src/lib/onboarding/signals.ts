// deriveSignals — pure. Rules exactly per plan C-Q1 table.
// A signal whose source answer is absent or skipped is omitted. Boolean rules emit a signal only when the rule yields true.
import { question, type Answers, type Household, type RowId } from './questions';
import { APP, DATA_CLASS } from './meta';

export type SignalKind = 'fact' | 'preference' | 'hard-constraint';
export interface Signal {
	id: string;
	value: unknown;
	from: RowId[];
	kind: SignalKind;
	interpretation: boolean;
	summaryText: string;
}

function val<T = unknown>(answers: Answers, id: RowId): T | undefined {
	const a = answers[id];
	return a && a.status === 'answered' ? (a.value as T) : undefined;
}

function label(id: RowId, optionId: string): string {
	return question(id).options.find((o) => o.id === optionId)?.label ?? optionId;
}
function labels(id: RowId, ids: string[]): string {
	return ids.map((x) => label(id, x).toLowerCase()).join(', ');
}
const scale = (v: number) => Math.round(((v - 1) / 4) * 100) / 100;

// Fixed Indonesian sentence template per signal id.
const TEMPLATES: Record<string, (v: any) => string> = {
	projectGoal: (v) => `Tujuan rumah: ${label('A1', v).toLowerCase()}.`,
	atmosphereWords: (v) => `Rumah impianmu terasa ${labels('A2', v)}.`,
	household: (v: Household) => {
		const parts = [
			v.adults && `${v.adults} dewasa`, v.toddlers && `${v.toddlers} balita`, v.schoolAge && `${v.schoolAge} anak usia sekolah`,
			v.teens && `${v.teens} remaja`, v.elderly && `${v.elderly} lansia`, v.liveInHelper && `${v.liveInHelper} ART menginap`
		].filter(Boolean);
		return `Penghuni: ${parts.join(', ')}${v.pets ? ', ada hewan peliharaan' : ''}.`;
	},
	futureChanges: (v) => `Perubahan 5–10 tahun lagi: ${labels('B2', v)}.`,
	growthStrategy: (v) => v === 'expand'
		? 'Keluarga kemungkinan bertambah, jadi kami usulkan rumah yang bisa tumbuh.'
		: 'Tidak ada rencana penambahan penghuni, jadi rumah tidak perlu disiapkan untuk tumbuh.',
	stepFreeNeed: () => 'Ada yang butuh akses tanpa undakan: kamar dan kamar mandi wajib di lantai dasar.',
	groundFloorBedroomPreferred: () => 'Ada lansia, jadi kami usulkan satu kamar tidur di lantai dasar.',
	daytimeOccupancy: (v) => `Siang hari di hari kerja, rumah ${label('C1', v).toLowerCase()}.`,
	needsWorkRoom: () => 'Ada yang kerja dari rumah, jadi kami usulkan ruang kerja.',
	kitchenMode: (v) => v === 'wet+dry'
		? 'Kamu sering masak besar, jadi kami usulkan dapur kotor terpisah dari dapur bersih.'
		: v === 'compact' ? 'Kamu jarang memasak, jadi dapur cukup ringkas.' : 'Kamu masak sederhana, jadi cukup satu dapur.',
	diningMode: (v) => `Keluarga biasa makan di ${label('C3', v).toLowerCase()}.`,
	socialHeart: (v) => `Keluarga paling sering berkumpul di ${label('C4', v).toLowerCase()}.`,
	needsFormalLiving: () => 'Tamu formal cukup sering datang, jadi kami usulkan ruang tamu.',
	needsGuestRoom: () => 'Kerabat cukup sering menginap, jadi kami usulkan kamar tamu.',
	hostsLargeGatherings: () => 'Rumah sering dipakai kumpul besar, jadi ruang bersama sebaiknya bisa dibuka menyatu.',
	privacyGradient: (v) => v <= 0.25 ? 'Tamu sebaiknya cukup di ruang depan.' : v >= 0.75 ? 'Tamu boleh masuk ke ruang keluarga.' : 'Tamu boleh sedikit masuk, tapi area keluarga tetap terjaga.',
	openness: (v) => v <= 0.25 ? 'Ruang bersama lebih suka menyatu terbuka.' : v >= 0.75 ? 'Ruang bersama lebih suka tertutup per fungsi.' : 'Ruang bersama setengah terbuka.',
	quietZones: (v) => `Yang butuh tenang: ${labels('D4', v)}.`,
	prospectVsRefuge: (v) => v === 'terang-lapang' ? 'Kamu lebih suka ruang yang terang dan lapang.' : 'Kamu lebih suka ruang yang teduh dan akrab.',
	openingPreference: (v) => v === 'banyak-bukaan-ke-taman' ? 'Kamu suka banyak bukaan ke taman.' : 'Kamu lebih suka dinding solid yang lebih privat.',
	ceilingPreference: (v) => v === 'plafon-tinggi' ? 'Kamu suka plafon tinggi.' : 'Kamu suka plafon rendah yang akrab.',
	coolingPreference: (v) => v <= 0.25 ? 'Untuk sejuk, kamu mengandalkan angin alami, jadi ventilasi silang diutamakan.' : v >= 0.75 ? 'Untuk sejuk, kamu lebih mengandalkan AC.' : 'Untuk sejuk, kamu memakai angin alami dan AC.',
	viewPreference: (v) => `Dari jendela utama: ${label('E3', v).toLowerCase()}.`,
	specialSpaces: (v) => `Ruang khusus yang dibutuhkan: ${labels('F1', v)}.`,
	priorities: (v: Record<string, number>) => {
		const top = Object.entries(v).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${label('F2', k).toLowerCase()} (${n})`);
		return `Prioritas koin: ${top.join(', ')}.`;
	}
};

export function summaryTextFor(id: string, value: unknown): string {
	const t = TEMPLATES[id];
	if (!t) throw new Error(`no template for signal ${id}`);
	return t(value);
}

export const SIGNAL_IDS = Object.keys(TEMPLATES);

export function deriveSignals(answers: Answers): Signal[] {
	const out: Signal[] = [];
	const push = (id: string, value: unknown, from: RowId[], kind: SignalKind, interpretation: boolean) =>
		out.push({ id, value, from, kind, interpretation, summaryText: summaryTextFor(id, value) });

	const a1 = val<string>(answers, 'A1');
	if (a1 !== undefined) push('projectGoal', a1, ['A1'], 'preference', false);
	const a2 = val<string[]>(answers, 'A2');
	if (a2 !== undefined) push('atmosphereWords', a2, ['A2'], 'preference', false);
	const b1 = val<Household>(answers, 'B1');
	if (b1 !== undefined) push('household', b1, ['B1'], 'fact', false);
	const b2 = val<string[]>(answers, 'B2');
	if (b2 !== undefined) {
		push('futureChanges', b2, ['B2'], 'fact', false);
		const expand = b2.includes('tambah-anak') || b2.includes('orang-tua-ikut-tinggal');
		push('growthStrategy', expand ? 'expand' : 'none', ['B2'], 'preference', true);
	}
	const b3 = val<string>(answers, 'B3');
	if (b3 === 'ya') push('stepFreeNeed', true, ['B3'], 'hard-constraint', false);
	if (b1 !== undefined && b1.elderly > 0 && b3 !== 'ya') {
		push('groundFloorBedroomPreferred', true, answers.B3 ? ['B1', 'B3'] : ['B1'], 'preference', true);
	}
	const c1 = val<string>(answers, 'C1');
	if (c1 !== undefined) push('daytimeOccupancy', c1, ['C1'], 'fact', false);
	if (c1 === 'wfh-setiap-hari' || (b2 ?? []).includes('mulai-kerja-dari-rumah')) {
		const from: RowId[] = [];
		if (c1 === 'wfh-setiap-hari') from.push('C1');
		if ((b2 ?? []).includes('mulai-kerja-dari-rumah')) from.push('B2');
		push('needsWorkRoom', true, from, 'preference', true);
	}
	const c2 = val<string>(answers, 'C2');
	if (c2 !== undefined) {
		const mode = c2 === 'jarang-beli' ? 'compact' : c2 === 'masak-sederhana' ? 'single' : 'wet+dry';
		push('kitchenMode', mode, ['C2'], 'preference', true);
	}
	const c3 = val<string>(answers, 'C3');
	if (c3 !== undefined) push('diningMode', c3, ['C3'], 'preference', false);
	const c4 = val<string>(answers, 'C4');
	if (c4 !== undefined) push('socialHeart', c4, ['C4'], 'preference', false);
	const d1 = val<Record<string, string>>(answers, 'D1');
	if (d1 !== undefined) {
		const often = (k: string) => d1[k] === 'sebulan-sekali' || d1[k] === 'tiap-minggu';
		if (often('tamu-formal')) push('needsFormalLiving', true, ['D1'], 'preference', true);
		if (often('kerabat-menginap')) push('needsGuestRoom', true, ['D1'], 'preference', true);
		if (often('kumpul-besar')) push('hostsLargeGatherings', true, ['D1'], 'preference', true);
	}
	const d2 = val<number>(answers, 'D2');
	if (d2 !== undefined) push('privacyGradient', scale(d2), ['D2'], 'preference', false);
	const d3 = val<number>(answers, 'D3');
	if (d3 !== undefined) push('openness', scale(d3), ['D3'], 'preference', false);
	const d4 = val<string[]>(answers, 'D4');
	if (d4 !== undefined) push('quietZones', d4, ['D4'], 'preference', false);
	const e1 = val<Record<string, string>>(answers, 'E1');
	if (e1 !== undefined) {
		const pairs = question('E1').pairs!;
		for (const p of pairs) if (e1[p.id]) push(p.signal, e1[p.id], ['E1'], 'preference', false);
	}
	const e2 = val<number>(answers, 'E2');
	if (e2 !== undefined) push('coolingPreference', scale(e2), ['E2'], 'preference', false);
	const e3 = val<string>(answers, 'E3');
	if (e3 !== undefined) push('viewPreference', e3, ['E3'], 'preference', false);
	const f1 = val<string[]>(answers, 'F1');
	if (f1 !== undefined) push('specialSpaces', f1, ['F1'], 'preference', false);
	const f2 = val<Record<string, number>>(answers, 'F2');
	if (f2 !== undefined) push('priorities', f2, ['F2'], 'preference', false);
	return out;
}

export interface OccupantProfile {
	schemaVersion: 'occupant-profile-v1';
	profileId: string;
	dataClass: typeof DATA_CLASS;
	path: 'quick' | 'full';
	answers: Answers;
	signals: Signal[];
	provenance: { app: string; version: string; completedAt: string };
}

export function buildProfile(briefId: string, path: 'quick' | 'full', answers: Answers, completedAt: string): OccupantProfile {
	return {
		schemaVersion: 'occupant-profile-v1',
		profileId: briefId,
		dataClass: DATA_CLASS,
		path,
		answers,
		signals: deriveSignals(answers),
		provenance: { app: APP.name, version: APP.version, completedAt }
	};
}

export function signalOf(profile: { signals: Signal[] } | null | undefined, id: string): unknown {
	return profile?.signals.find((s) => s.id === id)?.value;
}
