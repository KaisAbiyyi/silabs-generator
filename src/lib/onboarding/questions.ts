// Stage 1 question catalogue — copied verbatim from research tahap 1 §5 (normative per plan C-Q1).
// Pure data + pure path logic. No I/O.

export type RowId =
	| 'A1' | 'A2'
	| 'B1' | 'B2' | 'B3'
	| 'C1' | 'C2' | 'C3' | 'C4'
	| 'D1' | 'D2' | 'D3' | 'D4'
	| 'E1' | 'E2' | 'E3'
	| 'F1' | 'F2' | 'F3';

export type Form =
	| 'single'      // kartu pilih satu
	| 'multi'       // chip pilih banyak
	| 'household'   // stepper per kelompok
	| 'yesno'       // ya / tidak
	| 'matrix'      // jenis × frekuensi
	| 'slider5'     // penggeser 5 titik
	| 'pairs'       // pasangan gambar
	| 'coins'       // alokasi 10 koin
	| 'text';       // teks bebas opsional

export interface Option { id: string; label: string }

export interface Question {
	id: RowId;
	module: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
	text: string;
	form: Form;
	options: Option[];
	inti: boolean;
	sensitive?: boolean;
	maxChoices?: number;
	/** slider5: labels for value 1 and value 5 */
	ends?: [string, string];
	/** matrix: rows × columns */
	matrixRows?: Option[];
	/** pairs: three image pairs */
	pairs?: { id: 'pair1' | 'pair2' | 'pair3'; signal: string; a: Option; b: Option }[];
	why: string;
}

export const HOUSEHOLD_GROUPS = [
	{ id: 'adults', label: 'Dewasa' },
	{ id: 'toddlers', label: 'Anak balita' },
	{ id: 'schoolAge', label: 'Anak usia sekolah' },
	{ id: 'teens', label: 'Remaja' },
	{ id: 'elderly', label: 'Lansia' },
	{ id: 'liveInHelper', label: 'Asisten rumah tangga (menginap)' }
] as const;

export type HouseholdKey = (typeof HOUSEHOLD_GROUPS)[number]['id'];
export interface Household {
	adults: number; toddlers: number; schoolAge: number; teens: number; elderly: number; liveInHelper: number; pets: boolean;
}

export const FREQUENCIES: Option[] = [
	{ id: 'jarang', label: 'Jarang' },
	{ id: 'sebulan-sekali', label: 'Sebulan sekali' },
	{ id: 'tiap-minggu', label: 'Tiap minggu' }
];

export const QUESTIONS: Question[] = [
	{
		id: 'A1', module: 'A', text: 'Rumah ini untuk siapa dan untuk apa?', form: 'single', inti: true,
		options: [
			{ id: 'rumah-pertama-keluarga', label: 'Rumah pertama keluarga' },
			{ id: 'pindah-ke-rumah-lebih-besar', label: 'Pindah ke rumah lebih besar' },
			{ id: 'rumah-masa-pensiun', label: 'Rumah masa pensiun' },
			{ id: 'rumah-untuk-orang-tua', label: 'Rumah untuk orang tua' },
			{ id: 'disewakan-investasi', label: 'Disewakan/investasi' }
		],
		why: 'Tujuan rumah menentukan prioritas desain sejak awal (projectGoal).'
	},
	{
		id: 'A2', module: 'A', text: 'Rumah impianmu terasa…', form: 'multi', inti: true, maxChoices: 3,
		options: [
			{ id: 'tenang', label: 'Tenang' }, { id: 'hangat', label: 'Hangat' }, { id: 'terang', label: 'Terang' },
			{ id: 'lapang', label: 'Lapang' }, { id: 'hijau', label: 'Hijau' }, { id: 'rapi', label: 'Rapi' },
			{ id: 'ramai', label: 'Ramai' }, { id: 'privat', label: 'Privat' }, { id: 'sejuk', label: 'Sejuk' }
		],
		why: 'Kata suasana membantu memilih bentuk, cahaya, dan bahan ruang (atmosphereWords).'
	},
	{
		id: 'B1', module: 'B', text: 'Siapa saja yang akan tinggal?', form: 'household', inti: true, options: [],
		why: 'Jumlah penghuni per kelompok usia menjadi dasar batas jumlah kamar di tahap 3 (household).'
	},
	{
		id: 'B2', module: 'B', text: '5–10 tahun lagi, apa yang mungkin berubah?', form: 'multi', inti: true,
		options: [
			{ id: 'tambah-anak', label: 'Tambah anak' },
			{ id: 'orang-tua-ikut-tinggal', label: 'Orang tua ikut tinggal' },
			{ id: 'anak-mulai-mandiri', label: 'Anak mulai mandiri' },
			{ id: 'mulai-kerja-dari-rumah', label: 'Mulai kerja dari rumah' },
			{ id: 'buka-usaha-di-rumah', label: 'Buka usaha di rumah' },
			{ id: 'tidak-ada-perubahan', label: 'Tidak ada perubahan' }
		],
		why: 'Rencana ke depan menentukan apakah rumah perlu bisa tumbuh (futureChanges, growthStrategy).'
	},
	{
		id: 'B3', module: 'B', text: 'Ada yang kesulitan naik tangga atau butuh akses tanpa undakan?', form: 'yesno', inti: false, sensitive: true,
		options: [{ id: 'ya', label: 'Ya' }, { id: 'tidak', label: 'Tidak' }],
		why: 'Jika ya, kamar dan kamar mandi wajib ada di lantai dasar (stepFreeNeed).'
	},
	{
		id: 'C1', module: 'C', text: 'Siang hari di hari kerja, rumah biasanya…', form: 'single', inti: true,
		options: [
			{ id: 'kosong', label: 'Kosong' },
			{ id: 'ada-yang-di-rumah', label: 'Ada yang di rumah' },
			{ id: 'wfh-setiap-hari', label: 'Ada yang kerja/belajar dari rumah setiap hari' }
		],
		why: 'Siapa yang di rumah siang hari menentukan kebutuhan ruang kerja (daytimeOccupancy).'
	},
	{
		id: 'C2', module: 'C', text: 'Bagaimana kebiasaan memasak?', form: 'single', inti: true,
		options: [
			{ id: 'jarang-beli', label: 'Jarang, lebih sering beli' },
			{ id: 'masak-sederhana', label: 'Masak sederhana' },
			{ id: 'masak-besar', label: 'Sering masak besar (bumbu, gorengan, banyak asap)' }
		],
		why: 'Kebiasaan memasak menentukan ukuran dapur dan perlu tidaknya dapur kotor (kitchenMode).'
	},
	{
		id: 'C3', module: 'C', text: 'Keluarga biasa makan di mana?', form: 'single', inti: false,
		options: [
			{ id: 'meja-makan', label: 'Meja makan' }, { id: 'lesehan', label: 'Lesehan' },
			{ id: 'depan-tv', label: 'Depan TV' }, { id: 'tidak-tentu', label: 'Tidak tentu' }
		],
		why: 'Tempat makan menentukan perlu tidaknya ruang makan terpisah (diningMode).'
	},
	{
		id: 'C4', module: 'C', text: 'Di mana keluarga paling sering berkumpul?', form: 'single', inti: true,
		options: [
			{ id: 'ruang-keluarga-tv', label: 'Ruang keluarga/TV' },
			{ id: 'dapur-dan-meja-makan', label: 'Dapur dan meja makan' },
			{ id: 'teras-atau-taman', label: 'Teras atau taman' },
			{ id: 'masing-masing-di-kamar', label: 'Masing-masing di kamar' }
		],
		why: 'Tempat berkumpul menjadi ruang pusat denah (socialHeart).'
	},
	{
		id: 'D1', module: 'D', text: 'Seberapa sering rumah menerima tamu?', form: 'matrix', inti: true,
		options: FREQUENCIES,
		matrixRows: [
			{ id: 'tamu-formal', label: 'Tamu formal/kerja' },
			{ id: 'kerabat-menginap', label: 'Kerabat menginap' },
			{ id: 'kumpul-besar', label: 'Kumpul besar (arisan, pengajian, Lebaran)' }
		],
		why: 'Pola tamu menentukan ruang tamu formal, kamar tamu, dan ruang yang bisa dibuka menyatu (hostingProfile).'
	},
	{
		id: 'D2', module: 'D', text: 'Tamu sebaiknya…', form: 'slider5', inti: true, options: [],
		ends: ['cukup di ruang depan', 'boleh masuk ke ruang keluarga'],
		why: 'Batas tamu menentukan zonasi publik dan privat di denah (privacyGradient).'
	},
	{
		id: 'D3', module: 'D', text: 'Ruang bersama lebih suka…', form: 'slider5', inti: false, options: [],
		ends: ['menyatu terbuka', 'tertutup per fungsi'],
		why: 'Menentukan apakah ruang bersama dibuat terbuka atau dipisah dinding (openness).'
	},
	{
		id: 'D4', module: 'D', text: 'Siapa yang butuh tenang?', form: 'multi', inti: false,
		options: [
			{ id: 'yang-kerja-dari-rumah', label: 'Yang kerja dari rumah' },
			{ id: 'anak-belajar', label: 'Anak belajar' },
			{ id: 'tidur-siang', label: 'Tidur siang (bayi/lansia)' },
			{ id: 'tidak-ada', label: 'Tidak ada' }
		],
		why: 'Ruang tenang diletakkan jauh dari ruang ramai (quietZones).'
	},
	{
		id: 'E1', module: 'E', text: 'Pilih yang lebih kamu suka', form: 'pairs', inti: true, options: [],
		pairs: [
			{ id: 'pair1', signal: 'prospectVsRefuge', a: { id: 'terang-lapang', label: 'Terang-lapang' }, b: { id: 'teduh-akrab', label: 'Teduh-akrab' } },
			{ id: 'pair2', signal: 'openingPreference', a: { id: 'banyak-bukaan-ke-taman', label: 'Banyak bukaan ke taman' }, b: { id: 'dinding-solid-lebih-privat', label: 'Dinding solid lebih privat' } },
			{ id: 'pair3', signal: 'ceilingPreference', a: { id: 'plafon-tinggi', label: 'Plafon tinggi' }, b: { id: 'plafon-rendah-akrab', label: 'Plafon rendah akrab' } }
		],
		why: 'Pilihan gambar membantu menentukan bukaan, cahaya, dan tinggi plafon (prospectVsRefuge, openingPreference, ceilingPreference).'
	},
	{
		id: 'E2', module: 'E', text: 'Untuk sejuk, kamu lebih mengandalkan…', form: 'slider5', inti: false, options: [],
		ends: ['angin alami', 'AC'],
		why: 'Menentukan prioritas ventilasi silang dan arah bukaan (coolingPreference).'
	},
	{
		id: 'E3', module: 'E', text: 'Yang ingin terlihat dari jendela utama…', form: 'single', inti: false,
		options: [
			{ id: 'taman-tanaman', label: 'Taman/tanaman' },
			{ id: 'jalan-aktivitas-luar', label: 'Jalan/aktivitas luar' },
			{ id: 'tidak-penting-privat', label: 'Tidak penting, yang penting privat' }
		],
		why: 'Menentukan arah jendela utama dan letak taman (viewPreference).'
	},
	{
		id: 'F1', module: 'F', text: 'Ruang khusus yang dibutuhkan', form: 'multi', inti: true,
		options: [
			{ id: 'ruang-ibadah', label: 'Ruang ibadah' }, { id: 'area-jemur', label: 'Area jemur' },
			{ id: 'gudang', label: 'Gudang' }, { id: 'ruang-usaha-toko', label: 'Ruang usaha/toko' },
			{ id: 'ruang-hobi', label: 'Ruang hobi' }, { id: 'kamar-tamu', label: 'Kamar tamu' },
			{ id: 'kamar-art', label: 'Kamar ART' }, { id: 'parkir-motor', label: 'Parkir motor' },
			{ id: 'parkir-mobil', label: 'Parkir mobil' }
		],
		why: 'Ruang khusus yang kamu pilih langsung tercentang di daftar ruang tahap 3 (specialSpaces).'
	},
	{
		id: 'F2', module: 'F', text: 'Bagikan 10 koin ke yang paling penting', form: 'coins', inti: true,
		options: [
			{ id: 'kamar-tidur-luas', label: 'Kamar tidur luas' }, { id: 'ruang-keluarga-luas', label: 'Ruang keluarga luas' },
			{ id: 'dapur-nyaman', label: 'Dapur nyaman' }, { id: 'taman-hijau', label: 'Taman/hijau' },
			{ id: 'parkir', label: 'Parkir' }, { id: 'ruang-kerja', label: 'Ruang kerja' }
		],
		why: 'Koin menjadi bobot saat desain harus memilih di antara keinginan (priorities).'
	},
	{
		id: 'F3', module: 'F', text: 'Ada cerita dari rumah lama yang ingin dibawa atau dihindari?', form: 'text', inti: false, options: [],
		why: 'Ceritamu disimpan apa adanya untuk dibaca perancang, tidak ditafsirkan otomatis (narrative).'
	}
];

export const ROW_IDS = QUESTIONS.map((q) => q.id);
export const COINS_TOTAL = 10;
export const F3_MAX = 500;
export const A2_MAX = 3;
export const HOUSEHOLD_MAX = 6;

export function question(id: RowId): Question {
	const q = QUESTIONS.find((x) => x.id === id);
	if (!q) throw new Error(`unknown row ${id}`);
	return q;
}

export type AnswerValue = unknown;
export type Answer = { status: 'answered'; value: AnswerValue } | { status: 'skipped' };
export type Answers = Partial<Record<RowId, Answer>>;

function elderlyCount(answers: Answers): number {
	const b1 = answers.B1;
	if (!b1 || b1.status !== 'answered') return 0;
	return Number((b1.value as Household).elderly ?? 0);
}

/** Quick path: Inti rows in catalogue order, plus B3 right after B2 when B1.elderly > 0 (plan C-Q1 amendment). */
export function quickPath(answers: Answers): RowId[] {
	const out: RowId[] = [];
	for (const q of QUESTIONS) {
		if (q.inti) out.push(q.id);
		if (q.id === 'B2' && elderlyCount(answers) > 0) out.push('B3');
	}
	return out;
}

/** Rows shown after "Ceritakan lebih banyak": remaining rows in catalogue order (E1 again for pairs 2–3), F3 last. */
export function extraPath(answers: Answers): RowId[] {
	const quick = new Set(quickPath(answers));
	const out: RowId[] = [];
	for (const q of QUESTIONS) {
		if (q.id === 'F3') continue;
		if (q.id === 'E1') { out.push('E1'); continue; }
		if (!quick.has(q.id)) out.push(q.id);
	}
	out.push('F3');
	return out;
}

/** Full path order = quick rows then extra rows (E1 appears in both; second visit shows all three pairs). */
export function pathRows(path: 'quick' | 'full', answers: Answers): RowId[] {
	return path === 'quick' ? quickPath(answers) : [...quickPath(answers), ...extraPath(answers)];
}

/** E1 shows only pair 1 on the quick path; all three on the full path's second visit. */
export function pairsFor(phase: 'quick' | 'extra'): ('pair1' | 'pair2' | 'pair3')[] {
	return phase === 'quick' ? ['pair1'] : ['pair1', 'pair2', 'pair3'];
}

/** Validation of one answer value against its row. Returns true when "Lanjut" may be enabled. */
export function isValidAnswer(id: RowId, value: unknown, phase: 'quick' | 'extra' = 'quick'): boolean {
	const q = question(id);
	const optionIds = new Set(q.options.map((o) => o.id));
	switch (q.form) {
		case 'single':
		case 'yesno':
			return typeof value === 'string' && optionIds.has(value);
		case 'multi': {
			if (!Array.isArray(value) || value.length === 0) return false;
			if (q.maxChoices && value.length > q.maxChoices) return false;
			return value.every((v) => optionIds.has(v)) && new Set(value).size === value.length;
		}
		case 'household': {
			const h = value as Household;
			if (!h || typeof h !== 'object') return false;
			let total = 0;
			for (const g of HOUSEHOLD_GROUPS) {
				const n = h[g.id];
				if (!Number.isInteger(n) || n < 0 || n > HOUSEHOLD_MAX) return false;
				total += n;
			}
			return typeof h.pets === 'boolean' && total >= 1;
		}
		case 'matrix': {
			const m = value as Record<string, string>;
			if (!m || typeof m !== 'object') return false;
			return (q.matrixRows ?? []).every((r) => optionIds.has(m[r.id]));
		}
		case 'slider5':
			return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 5;
		case 'pairs': {
			const p = value as Record<string, string>;
			if (!p || typeof p !== 'object') return false;
			return pairsFor(phase).every((pid) => {
				const pair = q.pairs!.find((x) => x.id === pid)!;
				return p[pid] === pair.a.id || p[pid] === pair.b.id;
			});
		}
		case 'coins': {
			const c = value as Record<string, number>;
			if (!c || typeof c !== 'object') return false;
			let sum = 0;
			for (const o of q.options) {
				const n = c[o.id];
				if (!Number.isInteger(n) || n < 0) return false;
				sum += n;
			}
			return sum === COINS_TOTAL;
		}
		case 'text':
			return typeof value === 'string' && value.length <= F3_MAX;
	}
}
