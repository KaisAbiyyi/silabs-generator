// Server-side external fetches (plan D2, C-SITE 7). Sequential, 20 s timeout each, failures isolated per block.
// SILABS_OFFLINE_FIXTURES=1 → every call returns the matching file in fixtures/external/.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sources from './sources.json';
import { nominatimThrottle } from './throttle';
import { repoRoot } from './paths';
import { jakartaIso } from '../onboarding/meta';
import { bearingDeg, haversineM, sectorLabel, type Pin, type SiteExternals, type Surroundings } from '../onboarding/site';

export const USER_AGENT = 'silabs-generator/0.1 (local prototype)';
export const TIMEOUT_MS = 20_000;
export const SOURCES = sources as { thinkhazard: boolean; inarisk: boolean; openMeteoArchive: boolean; inariskLayers: string[] };

export class ExternalError extends Error {
	constructor(public status: number | null, message: string) { super(message); }
}

const offline = () => process.env.SILABS_OFFLINE_FIXTURES === '1';

function readFixture(name: string): unknown {
	const file = path.join(repoRoot(), 'fixtures', 'external', `${name}.json`);
	if (!fs.existsSync(file)) throw new ExternalError(null, `no offline fixture ${name}`);
	const j = JSON.parse(fs.readFileSync(file, 'utf8'));
	if (j && typeof j === 'object' && '__status' in j) throw new ExternalError(j.__status, 'fixture failure');
	return j;
}

interface FetchOpts { fixture: string; cacheDir?: string; params: unknown; init?: RequestInit }

export async function fetchJson(url: string, o: FetchOpts): Promise<any> {
	if (offline()) return readFixture(o.fixture);
	const cacheFile = o.cacheDir
		? path.join(o.cacheDir, `${o.fixture}-${crypto.createHash('sha1').update(JSON.stringify(o.params)).digest('hex')}.json`)
		: null;
	if (cacheFile && fs.existsSync(cacheFile)) return JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
	const res = await fetch(url, {
		...o.init,
		headers: { 'User-Agent': USER_AGENT, Accept: 'application/json', ...(o.init?.headers ?? {}) },
		signal: AbortSignal.timeout(TIMEOUT_MS)
	});
	if (!res.ok) throw new ExternalError(res.status, `HTTP ${res.status}`);
	const j = await res.json();
	if (cacheFile) {
		fs.writeFileSync(`${cacheFile}.tmp`, JSON.stringify(j));
		fs.renameSync(`${cacheFile}.tmp`, cacheFile);
	}
	return j;
}

// ---------- Nominatim (search on Enter only; throttled; memory cache for the process lifetime) ----------
export interface GeoResult { name: string; lat: number; lon: number; type: string }
const searchCache = new Map<string, GeoResult[]>();
export function normaliseQuery(q: string): string {
	return q.trim().toLowerCase().replace(/\s+/g, ' ');
}
export async function nominatimSearch(q: string): Promise<GeoResult[]> {
	const key = normaliseQuery(q);
	const hit = searchCache.get(key);
	if (hit) return hit;
	const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&countrycodes=id&q=${encodeURIComponent(key)}`;
	const j = await nominatimThrottle(() => fetchJson(url, { fixture: 'nominatim-search', params: key }));
	const out: GeoResult[] = (Array.isArray(j) ? j : []).map((r: any) => ({ name: String(r.display_name ?? r.name ?? ''), lat: Number(r.lat), lon: Number(r.lon), type: String(r.addresstype ?? r.type ?? '') }));
	searchCache.set(key, out);
	return out;
}

// ---------- Overpass (one POST per lot) ----------
export function overpassQuery(p: Pin): string {
	const a = `around:150,${p.lat},${p.lon}`;
	return `[out:json][timeout:25];
(
  way(${a})[highway];
  way(${a})[building];
  nwr(${a})[amenity~"school|place_of_worship|marketplace|hospital"];
  nwr(${a})[leisure=park];
  way(${a})[waterway];
  way(${a})[landuse];
);
out center tags;`;
}

const NOISY_ROADS = new Set(['motorway', 'trunk', 'primary', 'secondary']);
const GREEN_LANDUSE = new Set(['grass', 'forest', 'meadow', 'orchard', 'recreation_ground', 'village_green']);

export function mapOverpass(p: Pin, j: any, fetchedAt: string): Surroundings {
	const roads = new Map<string, NonNullable<Surroundings['roads']>[number]>();
	const noise: NonNullable<Surroundings['noiseSources']> = [];
	const green: NonNullable<Surroundings['green']> = [];
	const water: NonNullable<Surroundings['water']> = [];
	const landuse = new Set<string>();
	let buildings = 0;
	for (const el of j?.elements ?? []) {
		const t = el.tags ?? {};
		const c = el.center ?? (el.lat !== undefined ? { lat: el.lat, lon: el.lon } : null);
		if (!c) continue;
		const q = { lat: Number(c.lat), lon: Number(c.lon) };
		const distanceM = Math.round(haversineM(p, q));
		const b = Math.round(bearingDeg(p, q) * 10) / 10;
		const direction = sectorLabel(b);
		const name = String(t.name ?? '');
		if (t.highway) {
			const key = `${name}|${t.highway}`;
			const prev = roads.get(key);
			if (!prev || distanceM < prev.distanceM) roads.set(key, { name, class: String(t.highway), side: direction, distanceM, bearingDeg: b });
			if (NOISY_ROADS.has(t.highway)) noise.push({ kind: `road:${t.highway}`, name, distanceM, direction });
		}
		if (t.building) buildings++;
		if (t.amenity) noise.push({ kind: String(t.amenity), name, distanceM, direction });
		if (t.leisure === 'park') green.push({ kind: 'park', name, distanceM, direction });
		if (t.waterway) water.push({ kind: String(t.waterway), name, distanceM, direction });
		if (t.landuse) {
			landuse.add(String(t.landuse));
			if (GREEN_LANDUSE.has(t.landuse)) green.push({ kind: `landuse:${t.landuse}`, name, distanceM, direction });
		}
	}
	const byDist = <T extends { distanceM: number }>(a: T[]) => a.sort((x, y) => x.distanceM - y.distanceM).slice(0, 10);
	return {
		status: 'answered', source: 'osm-overpass', radiusM: 150, fetchedAt,
		roads: byDist([...roads.values()]), noiseSources: byDist(noise), green: byDist(green), water: byDist(water),
		landuse: [...landuse].sort(), buildingsCount: buildings
	};
}

// ---------- ThinkHazard (R1, probe-gated) ----------
export function stripAdminPrefix(name: string): string {
	return name.replace(/^(Kabupaten|Kota)\s+/i, '').trim();
}

async function thinkHazard(p: Pin, cacheDir: string, fetchedAt: string): Promise<SiteExternals['risk']['regional']> {
	const rev = await nominatimThrottle(() => fetchJson(
		`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=8&lat=${p.lat}&lon=${p.lon}`,
		{ fixture: 'nominatim-reverse', cacheDir, params: { lat: p.lat, lon: p.lon, zoom: 8 } }
	));
	const raw = rev?.address?.county ?? rev?.address?.city;
	if (!raw) return { status: 'ambiguous', source: 'thinkhazard' };
	const name = stripAdminPrefix(String(raw));
	const search = await fetchJson(`https://thinkhazard.org/en/administrativedivision?q=${encodeURIComponent(name)}`,
		{ fixture: 'thinkhazard-search', cacheDir, params: name });
	const matches = (search?.data ?? []).filter((d: any) =>
		String(d.admin0 ?? '').toLowerCase() === 'indonesia' && d.admin2 && String(d.admin2).toLowerCase() === name.toLowerCase() && typeof d.code === 'number');
	if (matches.length !== 1) return { status: 'ambiguous', source: 'thinkhazard', adminName: name };
	const report = await fetchJson(`https://thinkhazard.org/en/report/${matches[0].code}.json`,
		{ fixture: 'thinkhazard-report', cacheDir, params: matches[0].code });
	const levels: Record<string, string> = {};
	for (const h of Array.isArray(report) ? report : []) {
		const k = h?.hazardtype?.hazardtype, v = h?.hazardlevel?.title;
		if (typeof k === 'string' && typeof v === 'string') levels[k] = v;
	}
	return { status: 'answered', source: 'thinkhazard', adminName: name, levels, fetchedAt };
}

// ---------- Site context: all blocks, sequential ----------
export async function siteContext(p: Pin, cacheDir: string): Promise<SiteExternals> {
	const fetchedAt = jakartaIso();
	const ext: SiteExternals = {
		surroundings: { status: 'failed', source: 'osm-overpass', radiusM: 150 },
		climate: { status: 'not-fetched', source: 'open-meteo' },
		elevation: { status: 'failed', source: 'open-meteo-cop-dem-90m', precision: 'kasar' },
		risk: { regional: { status: 'not-fetched', source: 'thinkhazard' }, point: { status: 'not-fetched', source: 'inarisk' } }
	};
	try {
		const q = overpassQuery(p);
		const j = await fetchJson('https://overpass-api.de/api/interpreter', {
			fixture: 'overpass', cacheDir, params: q,
			init: { method: 'POST', body: new URLSearchParams({ data: q }).toString(), headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
		});
		ext.surroundings = mapOverpass(p, j, fetchedAt);
	} catch { /* surroundings stays failed */ }

	if (SOURCES.openMeteoArchive) {
		try {
			const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${p.lat}&longitude=${p.lon}&start_date=2025-01-01&end_date=2025-12-31&daily=temperature_2m_mean,precipitation_sum&timezone=Asia%2FJakarta`;
			const j = await fetchJson(url, { fixture: 'open-meteo-archive', cacheDir, params: { lat: p.lat, lon: p.lon, y: 2025 } });
			const t = (j?.daily?.temperature_2m_mean ?? []).filter((v: unknown) => typeof v === 'number') as number[];
			const r = (j?.daily?.precipitation_sum ?? []).filter((v: unknown) => typeof v === 'number') as number[];
			if (!t.length) throw new Error('no data');
			ext.climate = {
				status: 'answered', source: 'open-meteo', period: '2025',
				meanTempC: Math.round((t.reduce((a, b) => a + b, 0) / t.length) * 10) / 10,
				annualRainMm: Math.round(r.reduce((a, b) => a + b, 0)), fetchedAt
			};
		} catch { ext.climate = { status: 'failed', source: 'open-meteo' }; }
	}

	try {
		const j = await fetchJson(`https://api.open-meteo.com/v1/elevation?latitude=${p.lat}&longitude=${p.lon}`,
			{ fixture: 'open-meteo-elevation', cacheDir, params: { lat: p.lat, lon: p.lon } });
		const m = j?.elevation?.[0];
		if (typeof m !== 'number') throw new Error('no elevation');
		ext.elevation = { status: 'answered', source: 'open-meteo-cop-dem-90m', meters: m, precision: 'kasar', fetchedAt };
	} catch { /* stays failed */ }

	if (SOURCES.thinkhazard) {
		try { ext.risk.regional = await thinkHazard(p, cacheDir, fetchedAt); }
		catch { ext.risk.regional = { status: 'failed', source: 'thinkhazard' }; }
	}
	// R2 InaRISK: disabled by WP4 probe P2 (sources.json.inarisk = false) → stays not-fetched.
	return ext;
}
