import { describe, expect, test } from 'bun:test';
import { buildProgram, makeRoom, setDimensions } from '../src/lib/onboarding/program';
import { emptyStory, setSiteFacts, upsertEntry } from '../src/lib/onboarding/story';
import { validate } from '../src/lib/schemas/validate';

const ID = 'b-20261209-101010-abcd';
const AT = '2026-12-09T10:00:00+07:00';
const SITE = { lotAreaM2: 96, maxFootprintM2: 57.6, dependsOnAssumption: false, maxFloorsAnswered: null };

function validStory() {
	let s = emptyStory(ID, AT);
	s = upsertEntry(s, 'profil', 'Ingin rumah yang adem.', AT);
	s = upsertEntry(s, 'lokasi', 'Jalan depan 4 m.', AT);
	s = upsertEntry(s, 'program', 'Dapur dekat taman.', AT);
	s = upsertEntry(s, 'pesan', 'Utamakan ventilasi silang.', AT);
	s = setSiteFacts(s, {
		status: 'answered',
		lotWidthM: 8.1,
		lotDepthM: 12.1,
		position: 'hook',
		facing: 'barat-daya',
		frontRoadWidthM: 4,
		sideCondition: 'gang',
		sideWidthM: 1.5,
		noise: 'sedang',
		windFrom: 'barat-laut',
		dayTempC: { min: 33, max: 35 },
		soilNote: 'lempung merah padat'
	}, AT);
	return s;
}

function validProgramV2() {
	const customLiving = setDimensions(makeRoom('ruang-keluarga', 'M', 1, 'user'), { widthM: 4, depthM: 4.5 });
	const stdBed = makeRoom('kt-utama', 'M', 1, 'user');
	return buildProgram(ID, 1, [stdBed, customLiving], null, SITE, {}, AT);
}

describe('T2 owner-story-v1 and room-program-v2 schemas', () => {
	test('valid owner-story-v1 and room-program-v2 pass', () => {
		const st = validStory();
		expect(validate('owner-story-v1', st).ok).toBe(true);

		const pr = validProgramV2();
		expect(pr.schemaVersion).toBe('room-program-v2');
		expect(validate('room-program-v2', pr).ok).toBe(true);
	});

	test('negative: extra key on owner-story-v1 or room-program-v2 fails', () => {
		const s1 = { ...validStory(), extra: true };
		expect(validate('owner-story-v1', s1).ok).toBe(false);

		const s2 = validStory();
		(s2.siteFacts as any).extra = 1;
		expect(validate('owner-story-v1', s2).ok).toBe(false);

		const p1 = { ...validProgramV2(), extra: true };
		expect(validate('room-program-v2', p1).ok).toBe(false);

		const p2 = validProgramV2();
		(p2.rooms[1].dimensionsM as any).extra = 1;
		expect(validate('room-program-v2', p2).ok).toBe(false);
	});

	test('negative: dimensionsM.widthM = 0.5 fails (and > 12 or wrong step fails)', () => {
		const pLow = validProgramV2();
		pLow.rooms[1].dimensionsM!.widthM = 0.5;
		expect(validate('room-program-v2', pLow).ok).toBe(false);

		const pHigh = validProgramV2();
		pHigh.rooms[1].dimensionsM!.depthM = 12.5;
		expect(validate('room-program-v2', pHigh).ok).toBe(false);

		const pStep = validProgramV2();
		pStep.rooms[1].dimensionsM!.widthM = 3.05;
		expect(validate('room-program-v2', pStep).ok).toBe(false);
	});

	test('negative: owner-story-v1 text length, soilNote length, and siteFacts bounds', () => {
		const emptyText = validStory();
		emptyText.entries[0].text = '';
		expect(validate('owner-story-v1', emptyText).ok).toBe(false);

		const longSoil = validStory();
		longSoil.siteFacts.soilNote = 'x'.repeat(301);
		expect(validate('owner-story-v1', longSoil).ok).toBe(false);

		const badLot = validStory();
		badLot.siteFacts.lotWidthM = 2.5;
		expect(validate('owner-story-v1', badLot).ok).toBe(false);

		const badStep = validStory();
		badStep.siteFacts.lotWidthM = 8.05;
		expect(validate('owner-story-v1', badStep).ok).toBe(false);

		const badTemp = validStory();
		badTemp.siteFacts.dayTempC = { min: 14, max: 35 };
		expect(validate('owner-story-v1', badTemp).ok).toBe(false);
	});
});
