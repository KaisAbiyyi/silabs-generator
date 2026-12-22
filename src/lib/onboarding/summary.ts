// Ringkasan builder (plan C-SUM). Pure.
import { APP, DATA_CLASS } from './meta';
import type { OccupantProfile } from './signals';
import type { RoomProgram } from './program';
import type { SiteContext } from './site';
import type { OwnerStory } from './story';
import { briefSections, SECTION_TITLES } from './designBrief';

export type Rating = null | 'correct' | 'fix' | 'wrong';
export interface SummaryItem {
	itemId: string; stage: 1 | 2 | 3; text: string; from: string[];
	kind: 'fact' | 'preference' | 'constraint'; interpretation: boolean; assumption: boolean;
	rating: Rating; correction: string;
}
export const CORRECTION_MAX = 200;

export function buildSummary(
	profile: OccupantProfile | null | undefined,
	site: SiteContext | null | undefined,
	program: RoomProgram | null | undefined,
	story: OwnerStory | null = null,
	summary: { items: SummaryItem[] } | null = null
): SummaryItem[] {
	const sections = briefSections({ profile: profile ?? null, site: site ?? null, program: program ?? null, story, summary });
	const signals = profile?.signals ?? [];
	return sections.map((body, i) => ({
		itemId: `sec-${i + 1}`, stage: i < 3 ? 1 : i === 3 ? 2 : 3,
		text: `${i + 1}. ${SECTION_TITLES[i]}\n${body}`,
		from: i === 1 || i === 2 ? [...new Set(signals.flatMap((s) => s.from))] : [],
		kind: i === 6 ? 'constraint' : i === 1 ? 'preference' : 'fact',
		interpretation: (i === 1 || i === 2) && signals.some((s) => s.interpretation),
		assumption: i === 3 ? site?.status === 'answered' && site.derived.maxFootprintM2.dependsOnAssumption : i === 4 ? !!program?.budget.dependsOnAssumption : i === 8,
		rating: null, correction: ''
	}));
}

export function riskLine(risk: any): string {
	const parts: string[] = [];
	if (risk?.regional?.status === 'answered' && risk.regional.levels) {
		const lv = Object.entries(risk.regional.levels).map(([k, v]) => `${k}: ${v}`).join(', ');
		parts.push(`tingkat bahaya di ${risk.regional.adminName ?? 'wilayah ini'} — ${lv}`);
	}
	if (risk?.point?.status === 'answered' && risk.point.layers) {
		parts.push(`indeks InaRISK di titik — ${Object.entries(risk.point.layers).map(([k, v]) => `${k}: ${v}`).join(', ')}`);
	}
	const body = parts.length ? parts.join('; ') : 'data risiko belum diambil; cek peta resmi di inarisk.bnpb.go.id';
	return `Risiko bencana (indikatif, bukan kajian risiko resmi): ${body}.`;
}

export function buildSummaryDocument(briefId: string, items: SummaryItem[], confirmedAt: string) {
	return {
		schemaVersion: 'brief-summary-v1' as const,
		briefId,
		dataClass: DATA_CLASS,
		items,
		confirmedAt,
		provenance: { app: APP.name, version: APP.version }
	};
}
