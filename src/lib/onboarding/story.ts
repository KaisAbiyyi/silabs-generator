// Owner free-text story and map-free site facts (plan C-S1, D1). Pure — no I/O.
import { APP, DATA_CLASS, jakartaIso } from './meta';

export const STORY_MAX = 2000;
export const SOIL_NOTE_MAX = 300;

export const STORY_STAGES = ['profil', 'lokasi', 'program', 'pesan'] as const;
export type StoryStage = (typeof STORY_STAGES)[number];

export interface StoryEntry {
	stage: StoryStage;
	text: string;
}

export const SITE_POSITIONS = ['tengah', 'hook', 'tusuk-sate', 'ujung-gang'] as const;
export type SitePosition = (typeof SITE_POSITIONS)[number];

export const COMPASS_DIRECTIONS = [
	'utara', 'timur-laut', 'timur', 'tenggara',
	'selatan', 'barat-daya', 'barat', 'barat-laut'
] as const;
export type CompassDirection = (typeof COMPASS_DIRECTIONS)[number];

export const SIDE_CONDITIONS = ['jalan', 'gang', 'rumah-tetangga', 'lahan-kosong'] as const;
export type SideCondition = (typeof SIDE_CONDITIONS)[number];

export const NOISE_LEVELS = ['rendah', 'sedang', 'tinggi'] as const;
export type NoiseLevel = (typeof NOISE_LEVELS)[number];

export interface SiteFacts {
	status: 'answered' | 'skipped';
	lotWidthM?: number;
	lotDepthM?: number;
	position?: SitePosition;
	facing?: CompassDirection;
	frontRoadWidthM?: number;
	sideCondition?: SideCondition;
	sideWidthM?: number;
	noise?: NoiseLevel;
	windFrom?: CompassDirection;
	dayTempC?: { min: number; max: number };
	soilNote?: string;
}

export interface OwnerStory {
	schemaVersion: 'owner-story-v1';
	briefId: string;
	dataClass: typeof DATA_CLASS;
	entries: StoryEntry[];
	siteFacts: SiteFacts;
	provenance: { app: string; version: string; updatedAt: string };
}

export const STORY_HINTS: Record<StoryStage, string> = {
	profil:
		'Contoh: "Setelah seharian macet di jalan, saya ingin begitu buka pintu rasanya langsung adem." · "Anak balita bisa bermain aman tanpa langsung lari ke jalan." · "Dapur menyatu dengan ruang keluarga supaya tetap terhubung sambil memasak."',
	lokasi:
		'Contoh: "Jalan depan selebar 4 m cukup ramai motor pagi-sore, sisi barat terkena panas matahari sore."',
	program:
		'Contoh: "Ruang tamu menyatu dengan ruang keluarga supaya terasa lega, dapur menghadap ke taman belakang."',
	pesan:
		'Contoh: "Prioritaskan ventilasi silang dan teras yang teduh di sisi barat daya."'
};

export const STAGE_LABELS: Record<StoryStage, string> = {
	profil: 'Tentang rumah',
	lokasi: 'Tentang lahan',
	program: 'Tentang ruang',
	pesan: 'Pesan untuk arsitek'
};

export const POSITION_LABELS: Record<SitePosition, string> = {
	tengah: 'tengah deretan',
	hook: 'hook (sudut)',
	'tusuk-sate': 'tusuk sate',
	'ujung-gang': 'ujung gang'
};

export const DIRECTION_LABELS: Record<CompassDirection, string> = {
	utara: 'utara',
	'timur-laut': 'timur laut',
	timur: 'timur',
	tenggara: 'tenggara',
	selatan: 'selatan',
	'barat-daya': 'barat daya',
	barat: 'barat',
	'barat-laut': 'barat laut'
};

export const SIDE_CONDITION_LABELS: Record<SideCondition, string> = {
	jalan: 'jalan',
	gang: 'gang',
	'rumah-tetangga': 'rumah tetangga',
	'lahan-kosong': 'lahan kosong'
};

export const NOISE_LABELS: Record<NoiseLevel, string> = {
	rendah: 'rendah',
	sedang: 'sedang',
	tinggi: 'tinggi'
};

export function emptyStory(briefId: string, updatedAt = jakartaIso()): OwnerStory {
	return {
		schemaVersion: 'owner-story-v1',
		briefId,
		dataClass: DATA_CLASS,
		entries: [],
		siteFacts: { status: 'skipped' },
		provenance: { app: APP.name, version: APP.version, updatedAt }
	};
}

export function entryOf(story: OwnerStory | null | undefined, stage: StoryStage): string {
	return story?.entries.find((e) => e.stage === stage)?.text ?? '';
}

export function upsertEntry(
	story: OwnerStory,
	stage: StoryStage,
	text: string,
	updatedAt = jakartaIso()
): OwnerStory {
	const filtered = story.entries.filter((e) => e.stage !== stage);
	const nextEntries =
		text.trim().length === 0
			? filtered
			: [...filtered, { stage, text }].sort(
					(a, b) => STORY_STAGES.indexOf(a.stage) - STORY_STAGES.indexOf(b.stage)
				);
	return {
		...story,
		entries: nextEntries,
		provenance: { app: APP.name, version: APP.version, updatedAt }
	};
}

export function setSiteFacts(
	story: OwnerStory,
	facts: SiteFacts,
	updatedAt = jakartaIso()
): OwnerStory {
	const clean: SiteFacts = { status: facts.status };
	if (facts.lotWidthM !== undefined) clean.lotWidthM = facts.lotWidthM;
	if (facts.lotDepthM !== undefined) clean.lotDepthM = facts.lotDepthM;
	if (facts.position !== undefined) clean.position = facts.position;
	if (facts.facing !== undefined) clean.facing = facts.facing;
	if (facts.frontRoadWidthM !== undefined) clean.frontRoadWidthM = facts.frontRoadWidthM;
	if (facts.sideCondition !== undefined) clean.sideCondition = facts.sideCondition;
	if (facts.sideWidthM !== undefined) clean.sideWidthM = facts.sideWidthM;
	if (facts.noise !== undefined) clean.noise = facts.noise;
	if (facts.windFrom !== undefined) clean.windFrom = facts.windFrom;
	if (facts.dayTempC !== undefined) clean.dayTempC = { min: facts.dayTempC.min, max: facts.dayTempC.max };
	if (facts.soilNote !== undefined && facts.soilNote.trim().length > 0) clean.soilNote = facts.soilNote.trim();

	return {
		...story,
		siteFacts: clean,
		provenance: { app: APP.name, version: APP.version, updatedAt }
	};
}
