// Ringkasan builder (plan C-SUM). Pure.
import { APP, DATA_CLASS } from './meta';
import type { OccupantProfile } from './signals';
import type { RoomProgram } from './program';

export type Rating = null | 'correct' | 'fix' | 'wrong';
export interface SummaryItem {
	itemId: string; stage: 1 | 2 | 3; text: string; from: string[];
	kind: 'fact' | 'preference' | 'constraint'; interpretation: boolean; assumption: boolean;
	rating: Rating; correction: string;
}
export const CORRECTION_MAX = 200;

const fmt = (v: number) => v.toLocaleString('id-ID');

export function buildSummary(profile: OccupantProfile | null | undefined, site: any, program: RoomProgram | null | undefined): SummaryItem[] {
	const items: SummaryItem[] = [];
	const item = (p: Omit<SummaryItem, 'rating' | 'correction'>) => items.push({ ...p, rating: null, correction: '' });

	for (const s of profile?.signals ?? []) {
		item({
			itemId: `s1-${s.id}`, stage: 1, text: s.summaryText, from: s.from,
			kind: s.kind === 'hard-constraint' ? 'constraint' : s.kind, interpretation: s.interpretation, assumption: false
		});
	}

	if (site && site.status === 'answered') {
		const d = site.derived;
		item({ itemId: 's2-area', stage: 2, text: `Luas lahan sekitar ${fmt(d.areaM2.value)} m²${site.lot.assumption ? ' (asumsi: contoh ukuran lahan)' : ''}${d.areaWarning ? ' — di luar rentang wajar 30–2.000 m²' : ''}.`, from: ['L3'], kind: 'fact', interpretation: false, assumption: d.areaM2.dependsOnAssumption });
		if (d.facing.status === 'answered') {
			item({ itemId: 's2-facing', stage: 2, text: `Rumah menghadap ${d.facing.label} (${fmt(d.facing.azimuthDeg)}°)${d.facing.interpretation ? ', ditebak dari jalan terdekat' : ''}.`, from: ['L4'], kind: 'fact', interpretation: d.facing.interpretation, assumption: d.facing.dependsOnAssumption === true });
		} else {
			item({ itemId: 's2-facing', stage: 2, text: 'Arah hadap rumah belum diketahui.', from: ['L4'], kind: 'fact', interpretation: false, assumption: false });
		}
		item({ itemId: 's2-footprint', stage: 2, text: `Perkiraan luas lantai dasar maksimal ${fmt(d.maxFootprintM2.value)} m²${d.maxFootprintM2.dependsOnAssumption ? ' (asumsi)' : ''}.`, from: ['L3', 'L5'], kind: 'fact', interpretation: false, assumption: d.maxFootprintM2.dependsOnAssumption });
		item({ itemId: 's2-risk', stage: 2, text: riskLine(site.risk), from: ['L6'], kind: 'fact', interpretation: false, assumption: false });
	}

	if (program) {
		const b = program.budget;
		const budgetText = b.status === 'unchecked'
			? 'anggaran luas belum dicek karena lahan belum diketahui'
			: `batas ${fmt(b.maxFloorAreaM2!)} m²${b.dependsOnAssumption ? ' (asumsi)' : ''}`;
		item({ itemId: 's3-total', stage: 3, text: `Program ruang ${program.floors} lantai: ruang dalam ${fmt(b.interiorM2)} m² + sirkulasi ${fmt(b.circulationM2)} m² = ${fmt(b.totalM2)} m²; ${budgetText}.`, from: ['P1', 'P2'], kind: 'fact', interpretation: false, assumption: b.dependsOnAssumption });
		for (const w of program.warnings) {
			item({ itemId: `s3-w-${w.code}`, stage: 3, text: w.detail, from: ['P2'], kind: 'fact', interpretation: false, assumption: false });
		}
	}
	return items;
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
