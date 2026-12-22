import { householdOf, persons, LEVEL_LABEL, type RoomProgram } from './program';
import { QUESTIONS } from './questions';
import type { OccupantProfile } from './signals';
import { edgeNormalAzimuth, sectorLabel, RULES, type SiteContext, type XY } from './site';
import { DIRECTION_LABELS, NOISE_LABELS, POSITION_LABELS, SIDE_CONDITION_LABELS, STAGE_LABELS, STORY_STAGES, entryOf, type OwnerStory, type SiteFacts } from './story';
import { riskLine, type SummaryItem } from './summary';

export const MAX_NARRATIVE = 64 * 1024;
export const SECTION_TITLES = [
	'Cerita pemilik (kata-kata asli)', 'Suasana yang diinginkan', 'Penghuni dan keseharian',
	'Tapak dan lingkungan', 'Program ruang', 'Hubungan antar ruang',
	'Batasan yang wajib dipenuhi', 'Koreksi dari pemilik', 'Belum diketahui dan asumsi'
] as const;

type Parts = {
	profile: OccupantProfile | null;
	site: SiteContext | null;
	program: RoomProgram | null;
	story: OwnerStory | null;
	summary: { items: SummaryItem[] } | null;
};
type Input = Parts & { briefId: string | null; compiledAt: string | null };
const atmosphere = ['atmosphereWords', 'prospectVsRefuge', 'openingPreference', 'ceilingPreference', 'coolingPreference', 'openness', 'privacyGradient', 'quietZones', 'viewPreference'];
const occupants = ['household', 'futureChanges', 'growthStrategy', 'daytimeOccupancy', 'needsWorkRoom', 'kitchenMode', 'diningMode', 'socialHeart', 'needsFormalLiving', 'needsGuestRoom', 'hostsLargeGatherings', 'specialSpaces', 'priorities', 'projectGoal'];
const fmt = (n: number) => n.toLocaleString('id-ID');
const quote = (s: string) => s.replaceAll('\r', '').split('\n').map((line) => '> ' + line).join('\n');
const bullets = (lines: string[]) => lines.map((line) => '- ' + line).join('\n') || '_Belum diketahui._';

function factsLines(f: SiteFacts): string[] {
	const lines: string[] = [];
	const { lotWidthM: w, lotDepthM: d } = f;
	if (w !== undefined && d !== undefined) lines.push(`Ukuran lahan ${fmt(w)} × ${fmt(d)} m (${fmt(w * d)} m²)`);
	else if (w !== undefined) lines.push(`Lebar lahan ${fmt(w)} m`);
	else if (d !== undefined) lines.push(`Panjang lahan ${fmt(d)} m`);
	if (f.position) lines.push(`Posisi: ${POSITION_LABELS[f.position]}`);
	if (f.facing) lines.push(`Menghadap ${DIRECTION_LABELS[f.facing]}`);
	if (f.frontRoadWidthM !== undefined) lines.push(`Jalan depan selebar ${fmt(f.frontRoadWidthM)} m`);
	if (f.sideCondition || f.sideWidthM !== undefined) lines.push(`Samping: ${f.sideCondition ? SIDE_CONDITION_LABELS[f.sideCondition] : 'akses'}${f.sideWidthM !== undefined ? ` selebar ${fmt(f.sideWidthM)} m` : ''}`);
	if (f.noise) lines.push(`Kebisingan: ${NOISE_LABELS[f.noise]}`);
	if (f.windFrom) lines.push(`Angin dominan dari ${DIRECTION_LABELS[f.windFrom]}`);
	if (f.dayTempC) lines.push(`Suhu siang ${fmt(f.dayTempC.min)}–${fmt(f.dayTempC.max)} °C`);
	if (f.soilNote) lines.push(`Tanah: ${f.soilNote}`);
	return lines;
}

function siteSection(site: SiteContext | null, story: OwnerStory | null): string {
	const facts = story?.siteFacts.status === 'answered' ? factsLines(story.siteFacts) : [];
	if (!site || site.status !== 'answered') return facts.length ? bullets(facts) : '_Lahan belum diketahui._';
	const d = site.derived;
	const lines = [
		`Luas lahan ${fmt(d.areaM2.value)} m²${d.areaM2.dependsOnAssumption ? ' (asumsi)' : ''}`,
		'label' in d.facing ? `Menghadap ${d.facing.label} (${fmt(d.facing.azimuthDeg)}°)` : 'Arah hadap belum diketahui',
		`Luas lantai dasar maksimal ${fmt(d.maxFootprintM2.value)} m²${d.maxFootprintM2.dependsOnAssumption ? ' (asumsi)' : ''}`
	];
	const ring = site.lot.localPolygonM as XY[];
	if (site.lot.frontEdges.status === 'answered') lines.push('Sisi jalan: ' + (site.lot.frontEdges.edges as number[]).map((i) => sectorLabel(edgeNormalAzimuth(ring, i))).join(', '));
	for (const r of site.surroundings.roads ?? []) lines.push(`Jalan ${r.name || r.class} di sisi ${r.side}, ${fmt(r.distanceM)} m`);
	for (const [label, rows] of [['Sumber bising', site.surroundings.noiseSources], ['Ruang hijau', site.surroundings.green], ['Perairan', site.surroundings.water]] as const) {
		for (const r of rows ?? []) lines.push(`${label}: ${r.name || r.kind}, ${r.direction}, ${fmt(r.distanceM)} m`);
	}
	const c = site.climate;
	if (c.status === 'answered') {
		if (c.meanTempC !== undefined) lines.push(`Suhu rata-rata ${fmt(c.meanTempC)} °C`);
		if (c.annualRainMm !== undefined) lines.push(`Curah hujan tahunan ${fmt(c.annualRainMm)} mm`);
	}
	lines.push(riskLine(site.risk), `Matahari sore paling panas di sisi ${sectorLabel(edgeNormalAzimuth(ring, d.hottestEdge))}`);
	return bullets(lines) + (facts.length ? '\n\n**Catatan pemilik tentang lahan**\n' + bullets(facts) : '');
}

// Lot area from the owner's own measurements, only when both sides are known.
function ownerLotAreaM2(story: OwnerStory | null): number | null {
	if (story?.siteFacts.status !== 'answered') return null;
	const { lotWidthM: w, lotDepthM: d } = story.siteFacts;
	return w !== undefined && d !== undefined ? w * d : null;
}

function programSection(program: RoomProgram | null, story: OwnerStory | null): string {
	if (!program) return '_Program ruang belum diketahui._';
	const lines = ['| Ruang | Jumlah | Ukuran | Lantai | Catatan |', '| --- | --- | --- | --- | --- |'];
	const size = { S: 'kecil', M: 'sedang', L: 'besar', custom: 'ukuran pasti' };
	for (const r of program.rooms) {
		const area = r.dimensionsM ? `${r.dimensionsM.widthM} × ${r.dimensionsM.depthM} m (${r.areaM2} m²)` : `${r.areaM2} m² (usulan ${size[r.size]})`;
		lines.push(`| ${r.label} | ${r.count} | ${area} | ${r.floor ?? 'bebas'} | ${r.atmosphere.join(', ')} |`);
	}
	const b = program.budget;
	lines.push('', `Jumlah lantai: ${program.floors}`, `Ruang dalam ${fmt(b.interiorM2)} m² + sirkulasi ${fmt(b.circulationM2)} m² = ${fmt(b.totalM2)} m².`);
	const ownerArea = ownerLotAreaM2(story);
	const unchecked = ownerArea === null
		? 'Anggaran luas belum dicek karena lahan belum diketahui.'
		: `Anggaran luas belum dicek karena aturan bangunan belum diketahui; luas lahan menurut pemilik ${fmt(ownerArea)} m².`;
	lines.push(b.status === 'unchecked' ? unchecked : `Anggaran luas ${b.status === 'over' ? 'terlampaui' : 'terpenuhi'} (batas ${fmt(b.maxFloorAreaM2!)} m²${b.dependsOnAssumption ? ', asumsi' : ''}).`);
	for (const w of program.warnings) lines.push(w.detail);
	return lines.join('\n');
}

function unknowns({ profile, site, story, program }: Parts): string[] {
	const rows: string[] = [];
	if (!profile) rows.push('Profil penghuni belum diketahui.');
	else for (const q of QUESTIONS) if (!profile.answers[q.id] || profile.answers[q.id]?.status === 'skipped') rows.push(`Belum diketahui: ${q.text}`);
	if (site?.status === 'answered') {
		if (site.lot.assumption) rows.push('Ukuran lahan memakai contoh sementara.');
		if (site.lot.frontEdges.status === 'unknown') rows.push('Sisi jalan belum diketahui.');
		if (site.lot.frontEdges.interpretation) rows.push('Sisi jalan ditafsirkan dari jalan terdekat.');
		for (const rule of RULES) {
			const value = site.rules[rule.key];
			if (value.status === 'unknown') rows.push(`${rule.label}: belum diketahui${value.assumedValue !== undefined ? ` (asumsi ${fmt(value.assumedValue)})` : ''}.`);
		}
		if (site.derived.areaM2.dependsOnAssumption) rows.push('Luas lahan bergantung pada asumsi.');
		if (site.derived.facing.status === 'unknown') rows.push('Arah hadap belum diketahui.');
		if ('dependsOnAssumption' in site.derived.facing && site.derived.facing.dependsOnAssumption) rows.push('Arah hadap bergantung pada asumsi.');
		if (site.derived.maxFootprintM2.dependsOnAssumption) rows.push('Luas lantai dasar maksimal bergantung pada asumsi.');
		if (site.derived.buildablePolygonM.dependsOnAssumption) rows.push('Area yang bisa dibangun bergantung pada asumsi.');
		for (const [label, block] of [['Lingkungan', site.surroundings], ['Iklim', site.climate], ['Elevasi', site.elevation], ['Risiko regional', site.risk.regional], ['Risiko titik', site.risk.point], ['Gambar tapak', site.snapshot]] as const) {
			if (block.status !== 'answered') rows.push(`${label} belum diketahui.`);
		}
		rows.push('Risiko bencana: indikatif, bukan kajian risiko resmi');
	} else rows.push('Lokasi peta belum diketahui.');
	if (story?.siteFacts.status !== 'answered') rows.push('Fakta tapak tanpa peta belum diketahui.');
	else {
		const fields = { lotWidthM: 'Lebar lahan', lotDepthM: 'Panjang lahan', position: 'Posisi lahan', facing: 'Arah hadap', frontRoadWidthM: 'Lebar jalan depan', sideCondition: 'Kondisi samping', sideWidthM: 'Lebar akses samping', noise: 'Kebisingan', windFrom: 'Angin dominan', dayTempC: 'Suhu siang', soilNote: 'Kondisi tanah' } as const;
		for (const [key, label] of Object.entries(fields)) if (story.siteFacts[key as keyof SiteFacts] === undefined) rows.push(`${label} belum diketahui.`);
	}
	if (!program) rows.push('Program ruang belum diketahui.');
	else {
		rows.push(`Sirkulasi diasumsikan ${fmt(program.circulationFactor.value * 100)}%.`);
		if (program.budget.status === 'unchecked') rows.push(ownerLotAreaM2(story) === null ? 'Anggaran luas belum diketahui.' : 'Anggaran luas belum dicek terhadap aturan bangunan.');
		if (program.budget.dependsOnAssumption) rows.push('Anggaran luas bergantung pada asumsi.');
		for (const room of program.rooms.filter((r) => r.assumption)) rows.push(`${room.label}: usulan sementara.`);
	}
	return rows;
}

export function briefSections(parts: Parts, texts = STORY_STAGES.map((stage) => entryOf(parts.story, stage))): string[] {
	const { profile, site, program, story, summary } = parts;
	const signals = (ids: string[]) => bullets(ids.flatMap((id) => profile?.signals.filter((s) => s.id === id).map((s) => s.summaryText) ?? []));
	const storyBlocks = STORY_STAGES.flatMap((stage, i) => texts[i] ? [`**${STAGE_LABELS[stage]}:**\n${quote(texts[i])}`] : []);
	const constraints = [
		...(profile?.signals.filter((s) => s.kind === 'hard-constraint').map((s) => s.summaryText) ?? []),
		...(program?.hardConstraints.map((c) => c.code === 'GROUND_FLOOR_BATH' ? 'Kamar mandi wajib di lantai dasar.' : 'Kamar tidur wajib di lantai dasar.') ?? [])
	];
	const corrections = summary?.items.filter((i) => i.rating === 'wrong' || i.rating === 'fix').map((i) => `- ${i.itemId.startsWith('sec-') ? SECTION_TITLES[Number(i.itemId.slice(4)) - 1] ?? i.text : i.text}: ${i.rating === 'wrong' ? 'Salah' : 'Perlu dibetulkan'}${i.rating === 'fix' && i.correction ? '\n' + quote(i.correction) : ''}`) ?? [];
	return [storyBlocks.join('\n\n') || '_Pemilik tidak menulis cerita._', signals(atmosphere), signals(occupants), siteSection(site, story), programSection(program, story),
		bullets(program?.adjacency.filter((a) => a.confirmed).map((a) => `${a.aLabel} — ${a.bLabel}: ${LEVEL_LABEL[a.level]}`) ?? []),
		constraints.length ? bullets(constraints) : '_Tidak ada._', corrections.join('\n') || '_Tidak ada koreksi._', bullets(unknowns(parts))];
}

export function compileDesignBrief(input: Input): string {
	const first = entryOf(input.story, 'profil').split(/[.!?\n]/)[0].replaceAll('\r', '').trim();
	const n = persons(householdOf(input.profile));
	const title = first ? (Array.from(first).length > 60 ? Array.from(first).slice(0, 59).join('') + '…' : first) : n ? `Rumah untuk ${n} orang` : 'Rumah baru';
	const texts = STORY_STAGES.map((stage) => entryOf(input.story, stage));
	const header = `# Brief desain — ${title}\n_Data contoh (prototype) · dibuat ${input.compiledAt ?? 'belum diketahui'} · brief ${input.briefId ?? 'belum diketahui'}_\n\n`;
	const render = () => header + briefSections(input, texts).map((body, i) => `## ${i + 1}. ${SECTION_TITLES[i]}\n\n${body}`).join('\n\n') + '\n';
	const encoder = new TextEncoder();
	let document = render();
	for (let i = texts.length - 1; i >= 0 && encoder.encode(document).length > MAX_NARRATIVE; i--) {
		if (!texts[i]) continue;
		const chars = Array.from(texts[i]);
		let lo = 0, hi = chars.length - 1;
		texts[i] = '…';
		document = render();
		if (encoder.encode(document).length > MAX_NARRATIVE) continue;
		while (lo < hi) {
			const mid = Math.ceil((lo + hi) / 2);
			texts[i] = chars.slice(0, mid).join('') + '…';
			if (encoder.encode(render()).length <= MAX_NARRATIVE) lo = mid;
			else hi = mid - 1;
		}
		texts[i] = chars.slice(0, lo).join('') + '…';
		document = render();
	}
	if (encoder.encode(document).length > MAX_NARRATIVE) throw new Error('design-brief.md exceeds 64 KiB after story truncation');
	return document;
}
