import { describe, expect, test } from 'bun:test';
import {
	areaM2, buildSiteDocument, checkDrawnLot, edgeNormalAzimuth, normalizeRing, notFetchedExternals,
	rectangleLocal, rectangleLonLat, sectorLabel, selfIntersects, sunPosition, toLocal, toLonLat, type LonLat, type XY
} from '../src/lib/onboarding/site';
import { validate } from '../src/lib/schemas/validate';

const pin = { lat: -7, lon: 110.4 };

describe('U13 area', () => {
	test('8x15 m rectangle at -7 deg is 120 +/- 0.5 m2', () => {
		const a = areaM2(rectangleLonLat(pin, 8, 15, 0));
		expect(Math.abs(a - 120)).toBeLessThanOrEqual(0.5);
	});
	test('rotated rectangle keeps its area', () => {
		expect(Math.abs(areaM2(rectangleLonLat(pin, 8, 15, 37)) - 120)).toBeLessThanOrEqual(0.5);
	});
});

describe('U14 facing', () => {
	test('front edge on the north side faces 0.0 deg, utara', () => {
		const ring = rectangleLocal(8, 15, 0);
		expect(Math.round(edgeNormalAzimuth(ring, 0) * 10) / 10).toBe(0);
		expect(sectorLabel(edgeNormalAzimuth(ring, 0))).toBe('utara');
	});
	test('site document reports facing 0 / utara for the north front edge', () => {
		const doc = buildSiteDocument('t', {
			point: pin, lot: { source: 'dimensions', polygonLonLat: rectangleLonLat(pin, 8, 15, 0), widthM: 8, depthM: 15, rotationDeg: 0 },
			frontEdges: [0], rules: { kdbPercent: null, klb: null, gsbFrontM: null, gsbSideM: null, gsbRearM: null, maxFloors: null }
		}, notFetchedExternals(), { status: 'not-fetched' }, '2026-12-09T10:00:00+07:00');
		expect(doc.derived.facing).toMatchObject({ status: 'answered', azimuthDeg: 0, label: 'utara' });
		expect(doc.derived.maxFootprintM2.dependsOnAssumption).toBe(true);
		expect(validate('site-context-v1', doc).ok).toBe(true);
	});
	test('other sides: east 90 timur, south 180, west 270', () => {
		for (const [rot, label] of [[90, 'timur'], [180, 'selatan'], [270, 'barat']] as const) {
			const az = edgeNormalAzimuth(rectangleLocal(8, 15, rot), 0);
			expect(Math.abs(az - rot)).toBeLessThan(1e-6);
			expect(sectorLabel(az)).toBe(label);
		}
	});
});

describe('U15 sun convention', () => {
	test('June solstice near solar noon: sun in the north', () => {
		const { azimuthDeg } = sunPosition(new Date('2026-06-21T11:38:00+07:00'), -7.78, 110.37);
		const d = Math.min(Math.abs(azimuthDeg), 360 - azimuthDeg);
		expect(d).toBeLessThanOrEqual(15);
	});
	test('December solstice near solar noon: sun in the south', () => {
		const { azimuthDeg } = sunPosition(new Date('2026-12-21T11:38:00+07:00'), -7.78, 110.37);
		expect(Math.abs(azimuthDeg - 180)).toBeLessThanOrEqual(15);
	});
});

describe('U16 self-intersection', () => {
	test('bow-tie is rejected', () => {
		const bow: XY[] = [[0, 0], [10, 10], [10, 0], [0, 10]];
		expect(selfIntersects(bow)).toBe(true);
		const ll = bow.map((p) => toLonLat(pin, p)) as LonLat[];
		expect(checkDrawnLot(pin, ll)).toEqual({ ok: false, message: 'Garis batas tidak boleh bersilangan.' });
	});
	test('convex quad is accepted and returned CCW without the closing point', () => {
		const quad: XY[] = [[0, 0], [0, 10], [12, 11], [10, -1]]; // clockwise input
		const ll = quad.map((p) => toLonLat(pin, p)) as LonLat[];
		const r = checkDrawnLot(pin, [...ll, ll[0]]);
		expect(r.ok).toBe(true);
		if (r.ok) {
			expect(r.ring.length).toBe(4);
			const local = r.ring.map((p) => toLocal(pin, p));
			let s = 0;
			for (let i = 0; i < local.length; i++) { const [a, b] = local[i], [c, d] = local[(i + 1) % local.length]; s += a * d - c * b; }
			expect(s).toBeGreaterThan(0);
		}
		expect(normalizeRing(ll).length).toBe(4);
	});
	test('more than 12 points is rejected', () => {
		const many = Array.from({ length: 13 }, (_, i) => toLonLat(pin, [10 * Math.cos((i / 13) * 2 * Math.PI), 10 * Math.sin((i / 13) * 2 * Math.PI)])) as LonLat[];
		expect(checkDrawnLot(pin, many).ok).toBe(false);
	});
});
