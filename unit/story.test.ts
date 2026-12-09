import { describe, expect, test } from 'bun:test';
import {
	COMPASS_DIRECTIONS, DIRECTION_LABELS, NOISE_LABELS, NOISE_LEVELS, POSITION_LABELS, SIDE_CONDITIONS,
	SIDE_CONDITION_LABELS, SITE_POSITIONS, STAGE_LABELS, STORY_HINTS, STORY_MAX, STORY_STAGES,
	emptyStory, entryOf, setSiteFacts, upsertEntry
} from '../src/lib/onboarding/story';
import { validate } from '../src/lib/schemas/validate';

const ID = 'b-20261209-101010-abcd';
const AT = '2026-12-09T10:00:00+07:00';

describe('T1 owner-story pure helpers', () => {
	test('STORY_MAX is 2000 and STORY_HINTS.profil is present', () => {
		expect(STORY_MAX).toBe(2000);
		expect(STORY_HINTS.profil.length).toBeGreaterThan(20);
	});

	test('emptyStory creates valid owner-story-v1 with no entries', () => {
		const s = emptyStory(ID, AT);
		expect(s.schemaVersion).toBe('owner-story-v1');
		expect(s.entries).toEqual([]);
		expect(s.siteFacts).toEqual({ status: 'skipped' });
		expect(validate('owner-story-v1', s).ok).toBe(true);
	});

	test('upsertEntry adds, replaces (at most one per stage), and is pure', () => {
		const s0 = emptyStory(ID, AT);
		const s1 = upsertEntry(s0, 'profil', 'Rumah adem', AT);
		expect(s0.entries).toEqual([]);
		expect(s1.entries).toEqual([{ stage: 'profil', text: 'Rumah adem' }]);

		const s2 = upsertEntry(s1, 'lokasi', 'Dekat gang', AT);
		const s3 = upsertEntry(s2, 'profil', 'Rumah adem dan tenang', AT);
		expect(s3.entries).toEqual([
			{ stage: 'profil', text: 'Rumah adem dan tenang' },
			{ stage: 'lokasi', text: 'Dekat gang' }
		]);
		expect(entryOf(s3, 'profil')).toBe('Rumah adem dan tenang');
	});

	test('upsertEntry removes entry when text is empty or whitespace', () => {
		const s1 = upsertEntry(emptyStory(ID, AT), 'profil', 'Cerita awal', AT);
		const s2 = upsertEntry(s1, 'profil', '', AT);
		expect(s2.entries).toEqual([]);

		const s3 = upsertEntry(s1, 'profil', '   \n\t  ', AT);
		expect(s3.entries).toEqual([]);
	});

	test('2000-char limit passes schema; 2001 chars is rejected by schema', () => {
		const okStory = upsertEntry(emptyStory(ID, AT), 'profil', 'a'.repeat(STORY_MAX), AT);
		expect(validate('owner-story-v1', okStory).ok).toBe(true);

		const tooLong = upsertEntry(emptyStory(ID, AT), 'profil', 'a'.repeat(STORY_MAX + 1), AT);
		expect(tooLong.entries[0].text.length).toBe(2001);
		expect(validate('owner-story-v1', tooLong).ok).toBe(false);
	});

	test('setSiteFacts is pure and drops blank soilNote', () => {
		const s0 = emptyStory(ID, AT);
		const s1 = setSiteFacts(s0, { status: 'answered', lotWidthM: 8, lotDepthM: 12, position: 'hook', soilNote: '   ' }, AT);
		expect(s0.siteFacts).toEqual({ status: 'skipped' });
		expect(s1.siteFacts).toEqual({ status: 'answered', lotWidthM: 8, lotDepthM: 12, position: 'hook' });
		expect(validate('owner-story-v1', s1).ok).toBe(true);
	});

	test('Indonesian label maps cover every enum value without hyphen slugs', () => {
		for (const p of SITE_POSITIONS) {
			expect(POSITION_LABELS[p]).toBeTruthy();
			expect(POSITION_LABELS[p]).not.toContain('-');
		}
		for (const d of COMPASS_DIRECTIONS) {
			expect(DIRECTION_LABELS[d]).toBeTruthy();
			expect(DIRECTION_LABELS[d]).not.toContain('-');
		}
		for (const sc of SIDE_CONDITIONS) {
			expect(SIDE_CONDITION_LABELS[sc]).toBeTruthy();
			expect(SIDE_CONDITION_LABELS[sc]).not.toContain('-');
		}
		for (const n of NOISE_LEVELS) {
			expect(NOISE_LABELS[n]).toBeTruthy();
			expect(NOISE_LABELS[n]).not.toContain('-');
		}
		for (const st of STORY_STAGES) {
			expect(STAGE_LABELS[st]).toBeTruthy();
		}
	});
});
