// Persona fixtures → documents (plan C-PER). Pure; network blocks are 'not-fetched' here.
import type { Answers } from './questions';
import { buildProfile, type OccupantProfile } from './signals';
import { buildSiteDocument, buildSkippedSite, notFetchedExternals, rectangleLonLat, toLonLat, type LonLat, type RuleKey, type SiteInputs, type XY } from './site';
import { buildProgram, prefillRooms, siteBudgetInput, makeRoom, setDimensions, type RoomEntry, type RoomDimensions, type Size } from './program';
import { buildSummary, buildSummaryDocument } from './summary';
import { emptyStory, type OwnerStory } from './story';

export const PERSONA_IDS = ['demo-keluarga-muda', 'demo-multigenerasi', 'demo-pensiun', 'demo-usaha-rumah', 'demo-lewati-semua', 'demo-cibodas'] as const;
export type PersonaId = (typeof PERSONA_IDS)[number];

export interface PersonaLot {
	source: 'drawn' | 'dimensions' | 'preset';
	widthM?: number; depthM?: number; rotationDeg?: number; presetId?: string;
	/** drawn lots are written in local metres around the pin, CCW, edge 0 first */
	localPolygonM?: XY[];
}
export interface Persona {
	id: PersonaId;
	label: string;
	description: string;
	dataClass: 'dummy';
	profile: { path: 'quick' | 'full'; answers: Answers };
	site: { skip: true } | { skip?: false; point: { lat: number; lon: number }; lot: PersonaLot; frontEdges: number[] | null; rules: Record<RuleKey, number | null> };
	story?: Pick<OwnerStory, 'entries' | 'siteFacts'>;
	program: { floors: 1 | 2; overrides: Record<string, { count?: number; size?: Size; dimensionsM?: RoomDimensions }> };
}

export function personaLotPolygon(p: Persona): LonLat[] | null {
	if (p.site.skip) return null;
	const { point, lot } = p.site;
	if (lot.source === 'drawn') return lot.localPolygonM!.map((xy) => toLonLat(point, xy));
	return rectangleLonLat(point, lot.widthM!, lot.depthM!, lot.rotationDeg ?? 0);
}

export function personaSiteInputs(p: Persona): SiteInputs | null {
	if (p.site.skip) return null;
	const { point, lot, frontEdges, rules } = p.site;
	return {
		point,
		lot: { source: lot.source, polygonLonLat: personaLotPolygon(p)!, widthM: lot.widthM, depthM: lot.depthM, rotationDeg: lot.rotationDeg, presetId: lot.presetId },
		frontEdges,
		rules
	};
}

export function applyOverrides(rooms: RoomEntry[], overrides: Persona['program']['overrides']): RoomEntry[] {
	const out = rooms.map((r) => ({ ...r }));
	for (const [id, o] of Object.entries(overrides)) {
		let r = out.find((x) => x.roomId === id);
		if (!r) { r = makeRoom(id, o.size ?? 'S', 0, 'user'); out.push(r); }
		const fresh = makeRoom(id, o.size ?? (r.size === 'custom' ? 'M' : r.size), o.count ?? r.count, 'user');
		Object.assign(r, { size: fresh.size, areaM2: fresh.areaM2, count: fresh.count, source: 'user' });
		if (o.dimensionsM) Object.assign(r, setDimensions(r, o.dimensionsM));
	}
	return out.filter((r) => r.count > 0);
}

/** Build the four JSON documents for a persona without network or browser. */
export function personaDocuments(p: Persona, briefId: string, at: string) {
	const profile: OccupantProfile = buildProfile(briefId, p.profile.path, p.profile.answers, at);
	const inputs = personaSiteInputs(p);
	const site = inputs ? buildSiteDocument(briefId, inputs, notFetchedExternals(), { status: 'not-fetched' }, at) : buildSkippedSite(briefId);
	const rooms = applyOverrides(prefillRooms(profile), p.program.overrides);
	const program = buildProgram(briefId, p.program.floors, rooms, profile, siteBudgetInput(site), {}, at);
	const story = personaStory(p, briefId, at);
	const summary = buildSummaryDocument(briefId, buildSummary(profile, site, program, story), at);
	return { profile, site, program, summary, story };
}

export function personaStory(p: Persona, briefId: string, at: string): OwnerStory | null {
	return p.story ? { ...emptyStory(briefId, at), ...p.story } : null;
}
