// Stage 2 pure geometry and site-context-v1 builder (plan C-SITE, D8). No I/O.
// Conventions: angles in degrees, 0 = north, clockwise. Polygons [lon, lat], CCW outer ring, first point not repeated.
// Local metres: origin = pin, +X east, +Y north.
import turfArea from '@turf/area';
import SunCalc from 'suncalc';
import { APP, DATA_CLASS } from './meta';

export type LonLat = [number, number];
export type XY = [number, number];
export interface Pin { lat: number; lon: number }

const R = 6371008.8;
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const round = (v: number, step = 0.1) => Math.round(v / step) * step;
const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;
const r7 = (v: number) => Math.round(v * 1e7) / 1e7;

export function toLocal(pin: Pin, p: LonLat): XY {
	return [R * rad(p[0] - pin.lon) * Math.cos(rad(pin.lat)), R * rad(p[1] - pin.lat)];
}
export function toLonLat(pin: Pin, p: XY): LonLat {
	return [r7(pin.lon + deg(p[0] / (R * Math.cos(rad(pin.lat))))), r7(pin.lat + deg(p[1] / R))];
}

export function signedArea(ring: XY[]): number {
	let s = 0;
	for (let i = 0; i < ring.length; i++) {
		const [x1, y1] = ring[i];
		const [x2, y2] = ring[(i + 1) % ring.length];
		s += x1 * y2 - x2 * y1;
	}
	return s / 2;
}

/** Strip a repeated closing point; force counter-clockwise order. */
export function normalizeRing<T extends [number, number]>(ring: T[], pin?: Pin): T[] {
	let r = ring.slice();
	if (r.length > 1 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1]) r = r.slice(0, -1);
	const xy = pin ? r.map((p) => toLocal(pin, p as unknown as LonLat)) : (r as unknown as XY[]);
	if (signedArea(xy) < 0) r.reverse();
	return r;
}

function orient(a: XY, b: XY, c: XY): number {
	return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}
function segmentsIntersect(p1: XY, p2: XY, p3: XY, p4: XY): boolean {
	const d1 = orient(p3, p4, p1), d2 = orient(p3, p4, p2), d3 = orient(p1, p2, p3), d4 = orient(p1, p2, p4);
	if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return true;
	const on = (a: XY, b: XY, c: XY) => Math.min(a[0], b[0]) <= c[0] && c[0] <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= c[1] && c[1] <= Math.max(a[1], b[1]);
	if (d1 === 0 && on(p3, p4, p1)) return true;
	if (d2 === 0 && on(p3, p4, p2)) return true;
	if (d3 === 0 && on(p1, p2, p3)) return true;
	if (d4 === 0 && on(p1, p2, p4)) return true;
	return false;
}

/** Own segment-intersection test: true when any two non-adjacent edges touch or cross. */
export function selfIntersects(ring: XY[]): boolean {
	const n = ring.length;
	for (let i = 0; i < n; i++) {
		for (let j = i + 1; j < n; j++) {
			if (j === i + 1 || (i === 0 && j === n - 1)) continue;
			if (segmentsIntersect(ring[i], ring[(i + 1) % n], ring[j], ring[(j + 1) % n])) return true;
		}
	}
	return false;
}

export const POLYGON_MIN_POINTS = 3;
export const POLYGON_MAX_POINTS = 12;

export type LotCheck = { ok: true; ring: LonLat[] } | { ok: false; message: string };
export function checkDrawnLot(pin: Pin, ring: LonLat[]): LotCheck {
	const r = normalizeRing(ring, pin);
	if (r.length < POLYGON_MIN_POINTS || r.length > POLYGON_MAX_POINTS) return { ok: false, message: 'Batas lahan harus 3–12 titik.' };
	if (selfIntersects(r.map((p) => toLocal(pin, p)))) return { ok: false, message: 'Garis batas tidak boleh bersilangan.' };
	return { ok: true, ring: r };
}

/** Rectangle in local metres centred on the pin. Edge 0 is the front edge; its outward normal azimuth = rotationDeg. */
export function rectangleLocal(widthM: number, depthM: number, rotationDeg: number): XY[] {
	const w = widthM / 2, d = depthM / 2, t = rad(rotationDeg);
	const base: XY[] = [[w, d], [-w, d], [-w, -d], [w, -d]];
	return base.map(([x, y]) => [x * Math.cos(t) + y * Math.sin(t), -x * Math.sin(t) + y * Math.cos(t)] as XY);
}
export function rectangleLonLat(pin: Pin, widthM: number, depthM: number, rotationDeg: number): LonLat[] {
	return rectangleLocal(widthM, depthM, rotationDeg).map((p) => toLonLat(pin, p));
}

export const PRESETS = [
	{ id: '6x12', widthM: 6, depthM: 12 },
	{ id: '8x15', widthM: 8, depthM: 15 },
	{ id: '10x20', widthM: 10, depthM: 20 }
] as const;

export function areaM2(polygonLonLat: LonLat[]): number {
	const ring = [...polygonLonLat, polygonLonLat[0]];
	return turfArea({ type: 'Polygon', coordinates: [ring] });
}

export function normalizeAzimuth(a: number): number {
	return ((a % 360) + 360) % 360;
}

/** Outward-normal azimuth of edge i (from vertex i to i+1) of a CCW local ring. */
export function edgeNormalAzimuth(ring: XY[], i: number): number {
	const [x1, y1] = ring[i];
	const [x2, y2] = ring[(i + 1) % ring.length];
	const dx = x2 - x1, dy = y2 - y1;
	return normalizeAzimuth(deg(Math.atan2(dy, -dx)));
}

export function edgeLength(ring: XY[], i: number): number {
	const [x1, y1] = ring[i];
	const [x2, y2] = ring[(i + 1) % ring.length];
	return Math.hypot(x2 - x1, y2 - y1);
}

export const SECTORS = ['utara', 'timur laut', 'timur', 'tenggara', 'selatan', 'barat daya', 'barat', 'barat laut'] as const;
export function sectorLabel(az: number): string {
	return SECTORS[Math.round(normalizeAzimuth(az) / 45) % 8];
}

function angularDistance(a: number, b: number): number {
	const d = Math.abs(normalizeAzimuth(a) - normalizeAzimuth(b));
	return Math.min(d, 360 - d);
}

/** Edge whose outward normal azimuth is nearest to 270° (west). */
export function hottestEdge(ring: XY[]): number {
	let best = 0, bestD = Infinity;
	for (let i = 0; i < ring.length; i++) {
		const d = angularDistance(edgeNormalAzimuth(ring, i), 270);
		if (d < bestD) { bestD = d; best = i; }
	}
	return best;
}

/** Edge whose outward normal points closest to the given bearing (used for "nearest OSM road" inference). */
export function edgeFacing(ring: XY[], bearingDeg: number): number {
	let best = 0, bestD = Infinity;
	for (let i = 0; i < ring.length; i++) {
		const d = angularDistance(edgeNormalAzimuth(ring, i), bearingDeg);
		if (d < bestD) { bestD = d; best = i; }
	}
	return best;
}

/** Inward offset of the front edges only (Sutherland–Hodgman half-plane clip). */
export function buildablePolygon(ring: XY[], frontEdges: number[], gsbFrontM: number): XY[] {
	let poly = ring.slice();
	if (gsbFrontM <= 0) return poly;
	for (const i of frontEdges) {
		const [x1, y1] = ring[i];
		const [x2, y2] = ring[(i + 1) % ring.length];
		const len = Math.hypot(x2 - x1, y2 - y1);
		if (len === 0) continue;
		const n: XY = [-(y2 - y1) / len, (x2 - x1) / len]; // inward (left) normal for CCW
		const o: XY = [x1 + n[0] * gsbFrontM, y1 + n[1] * gsbFrontM];
		const side = (p: XY) => (p[0] - o[0]) * n[0] + (p[1] - o[1]) * n[1];
		const next: XY[] = [];
		for (let k = 0; k < poly.length; k++) {
			const a = poly[k], b = poly[(k + 1) % poly.length];
			const sa = side(a), sb = side(b);
			if (sa >= 0) next.push(a);
			if ((sa >= 0) !== (sb >= 0)) {
				const t = sa / (sa - sb);
				next.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
			}
		}
		poly = next;
		if (poly.length < 3) return [];
	}
	return poly;
}

/** mourner/suncalc azimuth (radians from south, westward positive) → degrees from north, clockwise. */
export function suncalcToNorthClockwise(azRad: number): number {
	return normalizeAzimuth((azRad * 180) / Math.PI + 180);
}

export const SUN_DATES = ['2026-06-21', '2026-12-21'] as const;
export const SUN_TIMES = ['07:00', '09:00', '12:00', '15:00', '17:00'] as const;
export interface SunSample { date: string; time: string; azimuthDeg: number; altitudeDeg: number }
export function sunPosition(at: Date, lat: number, lon: number): { azimuthDeg: number; altitudeDeg: number } {
	const p = SunCalc.getPosition(at, lat, lon);
	return { azimuthDeg: r1(suncalcToNorthClockwise(p.azimuth)), altitudeDeg: r1(deg(p.altitude)) };
}
export function sunTable(lat: number, lon: number): SunSample[] {
	const out: SunSample[] = [];
	for (const date of SUN_DATES) for (const time of SUN_TIMES) {
		out.push({ date, time, ...sunPosition(new Date(`${date}T${time}:00+07:00`), lat, lon) });
	}
	return out;
}

export function haversineM(a: Pin, b: Pin): number {
	const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
	const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
	return 2 * R * Math.asin(Math.sqrt(h));
}
export function bearingDeg(a: Pin, b: Pin): number {
	const y = Math.sin(rad(b.lon - a.lon)) * Math.cos(rad(b.lat));
	const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lon - a.lon));
	return normalizeAzimuth(deg(Math.atan2(y, x)));
}

// ---------- Rules (L5) ----------
export const RULES = [
	{ key: 'kdbPercent', label: 'KDB (%)', min: 10, max: 100, step: 1, assumed: 60 },
	{ key: 'klb', label: 'KLB', min: 0.1, max: 10, step: 0.1, assumed: null },
	{ key: 'gsbFrontM', label: 'GSB depan (m)', min: 0, max: 20, step: 0.5, assumed: 3 },
	{ key: 'gsbSideM', label: 'GSB samping (m)', min: 0, max: 20, step: 0.5, assumed: 0 },
	{ key: 'gsbRearM', label: 'GSB belakang (m)', min: 0, max: 20, step: 0.5, assumed: 0 },
	{ key: 'maxFloors', label: 'Maks. lantai', min: 1, max: 4, step: 1, assumed: null }
] as const;
export type RuleKey = (typeof RULES)[number]['key'];
export type RuleValue = { status: 'answered'; value: number } | { status: 'unknown'; assumedValue?: number; assumption?: true };

export function ruleValue(key: RuleKey, v: number | null): RuleValue {
	const def = RULES.find((r) => r.key === key)!;
	if (v !== null && v !== undefined && Number.isFinite(v)) return { status: 'answered', value: v };
	return def.assumed === null ? { status: 'unknown' } : { status: 'unknown', assumedValue: def.assumed, assumption: true };
}
export function effectiveRule(r: RuleValue): number | null {
	return r.status === 'answered' ? r.value : r.assumedValue ?? null;
}
export function ruleInRange(key: RuleKey, v: number): boolean {
	const def = RULES.find((r) => r.key === key)!;
	return Number.isFinite(v) && v >= def.min && v <= def.max;
}

// ---------- Document ----------
export type BlockStatus = 'answered' | 'unknown' | 'skipped' | 'not-fetched' | 'failed';

export interface SiteInputs {
	point: Pin;
	lot: {
		source: 'drawn' | 'dimensions' | 'preset';
		polygonLonLat: LonLat[];
		widthM?: number; depthM?: number; rotationDeg?: number; presetId?: string;
	};
	/** null = owner skipped L4 (infer from OSM road). */
	frontEdges: number[] | null;
	rules: Record<RuleKey, number | null>;
}

export interface Surroundings {
	status: 'answered' | 'failed' | 'not-fetched';
	source: 'osm-overpass';
	radiusM: 150;
	fetchedAt?: string;
	roads?: { name: string; class: string; side: string; distanceM: number; bearingDeg: number }[];
	noiseSources?: { kind: string; name: string; distanceM: number; direction: string }[];
	green?: { kind: string; name: string; distanceM: number; direction: string }[];
	water?: { kind: string; name: string; distanceM: number; direction: string }[];
	landuse?: string[];
	buildingsCount?: number;
}
export interface SiteExternals {
	surroundings: Surroundings;
	climate: { status: 'answered' | 'failed' | 'not-fetched'; source: 'open-meteo'; meanTempC?: number; annualRainMm?: number; period?: string; fetchedAt?: string };
	elevation: { status: 'answered' | 'failed' | 'not-fetched'; source: 'open-meteo-cop-dem-90m'; meters?: number; precision: 'kasar'; fetchedAt?: string };
	risk: {
		regional: { status: 'answered' | 'ambiguous' | 'failed' | 'not-fetched'; source: 'thinkhazard'; adminName?: string; levels?: Record<string, string>; fetchedAt?: string };
		point: { status: 'answered' | 'failed' | 'not-fetched'; source: 'inarisk'; layers?: Record<string, number>; note?: string; fetchedAt?: string };
	};
}

export const RISK_LABEL = 'indikatif, bukan kajian risiko resmi';
export const RISK_LINK = 'https://inarisk.bnpb.go.id';
export const OSM_ATTRIBUTION = '© OpenStreetMap contributors';
export const AREA_WARN_MIN = 30;
export const AREA_WARN_MAX = 2000;

export function notFetchedExternals(): SiteExternals {
	return {
		surroundings: { status: 'not-fetched', source: 'osm-overpass', radiusM: 150 },
		climate: { status: 'not-fetched', source: 'open-meteo' },
		elevation: { status: 'not-fetched', source: 'open-meteo-cop-dem-90m', precision: 'kasar' },
		risk: { regional: { status: 'not-fetched', source: 'thinkhazard' }, point: { status: 'not-fetched', source: 'inarisk' } }
	};
}

/** Nearest OSM road → front edge (interpretation). Returns null when no road is known. */
export function inferFrontEdges(inputs: SiteInputs, surroundings: Surroundings): number[] | null {
	const road = (surroundings.roads ?? []).slice().sort((a, b) => a.distanceM - b.distanceM)[0];
	if (!road) return null;
	const ring = inputs.lot.polygonLonLat.map((p) => toLocal(inputs.point, p));
	return [edgeFacing(ring, road.bearingDeg)];
}

export type SnapshotInfo = { status: 'answered'; widthPx: number; heightPx: number } | { status: 'failed' } | { status: 'not-fetched' };

export function buildSiteDocument(
	siteId: string,
	inputs: SiteInputs,
	ext: SiteExternals,
	snapshot: SnapshotInfo,
	completedAt: string
) {
	const pin = inputs.point;
	const polygon = normalizeRing(inputs.lot.polygonLonLat, pin);
	const ring = polygon.map((p) => toLocal(pin, p));
	const area = areaM2(polygon);
	const lotAssumption = inputs.lot.source === 'preset';

	let frontEdges: any;
	let fe: number[] = [];
	if (inputs.frontEdges && inputs.frontEdges.length > 0) {
		fe = inputs.frontEdges.slice().sort((a, b) => a - b);
		frontEdges = lotAssumption
			? { status: 'answered', edges: fe, source: 'preset', interpretation: false, assumption: true }
			: { status: 'answered', edges: fe, source: 'user', interpretation: false };
	} else {
		const inferred = inferFrontEdges({ ...inputs, lot: { ...inputs.lot, polygonLonLat: polygon } }, ext.surroundings);
		if (inferred) { fe = inferred; frontEdges = { status: 'answered', edges: fe, source: 'osm-nearest-road', interpretation: true }; }
		else frontEdges = { status: 'unknown' };
	}

	const rules = Object.fromEntries(RULES.map((r) => [r.key, ruleValue(r.key, inputs.rules[r.key])])) as Record<RuleKey, RuleValue>;
	const kdb = effectiveRule(rules.kdbPercent)!;
	const gsbFront = effectiveRule(rules.gsbFrontM)!;
	const kdbAssumed = rules.kdbPercent.status === 'unknown';
	const gsbAssumed = rules.gsbFrontM.status === 'unknown';
	const buildable = buildablePolygon(ring, fe, gsbFront);
	const buildableArea = buildable.length >= 3 ? Math.abs(signedArea(buildable)) : 0;

	const facing = fe.length > 0
		? (() => { const az = round(edgeNormalAzimuth(ring, fe[0])); return { status: 'answered', azimuthDeg: r1(az), label: sectorLabel(az), interpretation: frontEdges.interpretation === true, ...(lotAssumption ? { dependsOnAssumption: true } : {}) }; })()
		: { status: 'unknown' };

	const attributions = [OSM_ATTRIBUTION];
	if (ext.climate.status === 'answered' || ext.elevation.status === 'answered') attributions.push('Weather data by Open-Meteo.com (CC BY 4.0)');
	if (ext.elevation.status === 'answered') attributions.push('Copernicus DEM GLO-90 (via Open-Meteo)');
	if (ext.risk.regional.status === 'answered') attributions.push('ThinkHazard! (GFDRR)');
	if (ext.risk.point.status === 'answered') attributions.push('InaRISK BNPB (demo, belum ada izin resmi)');

	return {
		schemaVersion: 'site-context-v1' as const,
		siteId,
		dataClass: DATA_CLASS,
		status: 'answered' as const,
		consent: { location: true },
		point: { lat: r7(pin.lat), lon: r7(pin.lon), source: 'user-pin' as const },
		lot: {
			status: 'answered' as const,
			source: inputs.lot.source,
			assumption: lotAssumption,
			officialBoundary: false,
			polygonLonLat: polygon,
			localPolygonM: ring.map(([x, y]) => [r2(x), r2(y)]),
			edgeLengthsM: ring.map((_, i) => r2(edgeLength(ring, i))),
			...(inputs.lot.source !== 'drawn' ? { dimensions: { widthM: inputs.lot.widthM!, depthM: inputs.lot.depthM!, rotationDeg: inputs.lot.rotationDeg ?? 0 } } : {}),
			...(inputs.lot.presetId ? { presetId: inputs.lot.presetId } : {}),
			frontEdges
		},
		rules,
		derived: {
			areaM2: { value: r1(area), dependsOnAssumption: lotAssumption },
			areaWarning: area < AREA_WARN_MIN || area > AREA_WARN_MAX,
			facing,
			maxFootprintM2: { value: r1((area * kdb) / 100), dependsOnAssumption: kdbAssumed || lotAssumption },
			buildablePolygonM: {
				value: buildable.map(([x, y]) => [r2(x), r2(y)]),
				areaM2: r1(buildableArea),
				dependsOnAssumption: gsbAssumed || lotAssumption,
				note: 'GSB depan diterapkan pada sisi jalan saja; GSB samping/belakang dicatat, tidak diterapkan di v1.0.'
			},
			hottestEdge: hottestEdge(ring),
			sun: sunTable(pin.lat, pin.lon)
		},
		surroundings: ext.surroundings,
		climate: ext.climate,
		elevation: ext.elevation,
		risk: { label: RISK_LABEL, regional: ext.risk.regional, point: ext.risk.point, link: RISK_LINK },
		snapshot: snapshot.status === 'answered'
			? { status: 'answered' as const, path: 'site-snapshot.png', widthPx: snapshot.widthPx, heightPx: snapshot.heightPx, northUp: true, scaleBar: true }
			: { status: snapshot.status },
		attributions,
		provenance: { app: APP.name, version: APP.version, completedAt }
	};
}

export function buildSkippedSite(siteId: string) {
	return { schemaVersion: 'site-context-v1' as const, siteId, dataClass: DATA_CLASS, status: 'skipped' as const };
}

export type SiteContext = ReturnType<typeof buildSiteDocument> | ReturnType<typeof buildSkippedSite>;
