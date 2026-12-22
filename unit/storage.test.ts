import { describe, expect, spyOn, test } from 'bun:test';
import fs from 'node:fs';
import path from 'node:path';
import { activate, briefDir, createBrief, deleteBrief, readPart, readNarrative, renameWithRetry, StorageError, writePart, writeSnapshot } from '../src/lib/server/storage';
import { buildProfile } from '../src/lib/onboarding/signals';
import { buildProgram, makeRoom } from '../src/lib/onboarding/program';
import { emptyStory, upsertEntry } from '../src/lib/onboarding/story';
import { buildSummaryDocument } from '../src/lib/onboarding/summary';
import { tempRoot } from './helpers';

const status = (fn: () => void) => { try { fn(); return 0; } catch (e) { return e instanceof StorageError ? e.status : -1; } };

describe('U1 atomic write + schema gate', () => {
	test('valid profile is written, no .tmp left', () => {
		const root = tempRoot('u1');
		const { briefId } = createBrief(root);
		writePart(root, briefId, 'profile', buildProfile(briefId, 'quick', { A1: { status: 'skipped' } }, '2026-12-09T10:00:00+07:00'));
		const files = fs.readdirSync(path.join(root, briefId));
		expect(files).toContain('occupant-profile.json');
		expect(files.some((f) => f.endsWith('.tmp'))).toBe(false);
	});
	test('profile with an extra key → 422, no file', () => {
		const root = tempRoot('u1b');
		const { briefId } = createBrief(root);
		const doc = { ...buildProfile(briefId, 'quick', {}, '2026-12-09T10:00:00+07:00'), extra: 1 };
		expect(status(() => writePart(root, briefId, 'profile', doc))).toBe(422);
		expect(fs.existsSync(path.join(root, briefId, 'occupant-profile.json'))).toBe(false);
	});
	test('snapshot must be PNG', () => {
		const root = tempRoot('u1c');
		const { briefId } = createBrief(root);
		expect(status(() => writeSnapshot(root, briefId, Buffer.from('not a png')))).toBe(400);
		expect(fs.existsSync(path.join(root, briefId, 'site-snapshot.png'))).toBe(false);
	});
});

describe('U2 id regex / traversal', () => {
	test('../x → 400 and nothing outside the root is touched', () => {
		const root = tempRoot('u2');
		const parent = path.dirname(root);
		const before = fs.readdirSync(parent).sort();
		expect(status(() => briefDir(root, '../x'))).toBe(400);
		expect(status(() => writePart(root, '../x', 'profile', {}))).toBe(400);
		expect(status(() => deleteBrief(root, '..'))).toBe(400);
		expect(fs.readdirSync(parent).sort()).toEqual(before);
	});
	test('well-formed but missing id → 404', () => {
		expect(status(() => briefDir(tempRoot('u2b'), 'b-20261209-101010-abcd'))).toBe(404);
	});
});

describe('U4 activate / delete', () => {
	function ready(root: string) {
		const { briefId } = createBrief(root);
		writePart(root, briefId, 'profile', buildProfile(briefId, 'quick', { A1: { status: 'skipped' } }, '2026-12-09T10:00:00+07:00'));
		writePart(root, briefId, 'summary', buildSummaryDocument(briefId, [], '2026-12-09T10:00:00+07:00'));
		return briefId;
	}
	test('activate needs summary + one stage', () => {
		const root = tempRoot('u4a');
		const { briefId } = createBrief(root);
		expect(status(() => activate(root, briefId))).toBe(422);
	});
	test('delete active → active.json gone', () => {
		const root = tempRoot('u4b');
		const id = ready(root);
		activate(root, id);
		expect(JSON.parse(fs.readFileSync(path.join(root, 'active.json'), 'utf8')).briefId).toBe(id);
		deleteBrief(root, id);
		expect(fs.existsSync(path.join(root, 'active.json'))).toBe(false);
		expect(fs.existsSync(path.join(root, id))).toBe(false);
	});
	test('T6 narrative committed before active pointer', () => {
		const root = tempRoot('t6-order');
		const id = ready(root);
		// Fail the pointer rename after the narrative is written.
		fs.mkdirSync(path.join(root, 'active.json'));
		expect(() => activate(root, id)).toThrow();
		expect(readNarrative(root, id)).toStartWith('# Brief desain');
		expect(fs.statSync(path.join(root, 'active.json')).isDirectory()).toBe(true);
	});
	test('T6 compile failure leaves no active pointer', () => {
		const root = tempRoot('t6-fail');
		const id = ready(root);
		const big = Array.from({ length: 350 }, (_, i) => ({
			itemId: `legacy-${i}`, stage: 1 as const, text: 'x'.repeat(205), from: [],
			kind: 'fact' as const, interpretation: false, assumption: false, rating: 'wrong' as const, correction: ''
		}));
		writePart(root, id, 'summary', buildSummaryDocument(id, big, '2026-12-09T10:00:00+07:00'));
		expect(() => activate(root, id)).toThrow('exceeds 64 KiB');
		expect(fs.existsSync(path.join(root, 'active.json'))).toBe(false);
		expect(readNarrative(root, id)).toBeNull();
	});
	test('delete another brief leaves active.json', () => {
		const root = tempRoot('u4c');
		const a = ready(root);
		let b = ready(root);
		while (b === a) b = ready(root);
		activate(root, a);
		deleteBrief(root, b);
		expect(JSON.parse(fs.readFileSync(path.join(root, 'active.json'), 'utf8')).briefId).toBe(a);
	});
});

describe('T4 story storage + program v1/v2 read compatibility', () => {
	test('writePart story writes owner-story.json atomically and reads back', () => {
		const root = tempRoot('t4a');
		const { briefId } = createBrief(root);
		const story = upsertEntry(emptyStory(briefId, '2026-12-09T10:00:00+07:00'), 'profil', 'Rumah nyaman', '2026-12-09T10:00:00+07:00');
		writePart(root, briefId, 'story', story);
		const files = fs.readdirSync(path.join(root, briefId));
		expect(files).toContain('owner-story.json');
		expect(files.some((f) => f.endsWith('.tmp'))).toBe(false);
		expect(readPart(root, briefId, 'story')).toEqual(story);
	});

	test('story write for unknown brief → 404', () => {
		const root = tempRoot('t4b');
		const unknownId = 'b-20261209-101010-abcd';
		const story = emptyStory(unknownId, '2026-12-09T10:00:00+07:00');
		expect(status(() => writePart(root, unknownId, 'story', story))).toBe(404);
	});

	test('existing room-program-v1 file validates against v1 when read; v1 rejected on write', () => {
		const root = tempRoot('t4c');
		const { briefId } = createBrief(root);
		const v2 = buildProgram(briefId, 1, [makeRoom('kt-utama', 'M', 1, 'user')], null, { lotAreaM2: null, maxFootprintM2: null, dependsOnAssumption: false, maxFloorsAnswered: null }, {}, '2026-12-09T10:00:00+07:00');
		const v1 = { ...v2, schemaVersion: 'room-program-v1' };
		expect(status(() => writePart(root, briefId, 'program', v1))).toBe(422);

		fs.writeFileSync(path.join(root, briefId, 'room-program.json'), JSON.stringify(v1, null, 2));
		expect(readPart(root, briefId, 'program')).toEqual(v1);
	});
});

describe('rename retry (Windows reader holds the target)', () => {
	const fail = (code: string) => Object.assign(new Error(code), { code });
	function run(errors: Error[]) {
		let attempts = 0;
		const slept: number[] = [];
		let thrown: unknown;
		try {
			renameWithRetry('a', 'b', () => { const e = errors[attempts++]; if (e) throw e; }, (ms) => slept.push(ms));
		} catch (e) { thrown = e; }
		return { attempts, slept, thrown };
	}
	test('succeeds after 2 EPERM failures', () => {
		expect(run([fail('EPERM'), fail('EPERM')])).toEqual({ attempts: 3, slept: [20, 40], thrown: undefined });
	});
	test('gives up after 5 attempts and throws the original error', () => {
		const errors = ['EPERM', 'EBUSY', 'EACCES', 'EPERM', 'EBUSY', 'EPERM'].map(fail);
		const r = run(errors);
		expect(r.attempts).toBe(5);
		expect(r.slept).toEqual([20, 40, 80, 160]);
		expect(r.thrown).toBe(errors[4]);
	});
	test('ENOENT is not retried', () => {
		const error = fail('ENOENT');
		const r = run([error]);
		expect(r).toMatchObject({ attempts: 1, slept: [] });
		expect(r.thrown).toBe(error);
	});
	test('final failure through writePart leaves no .tmp and the target unchanged', () => {
		const root = tempRoot('retry');
		const { briefId } = createBrief(root);
		const story = emptyStory(briefId, '2026-12-09T10:00:00+07:00');
		writePart(root, briefId, 'story', story);
		const file = path.join(root, briefId, 'owner-story.json');
		const before = fs.readFileSync(file, 'utf8');
		const error = fail('EPERM');
		const spy = spyOn(fs, 'renameSync').mockImplementation(() => { throw error; });
		try {
			expect(() => writePart(root, briefId, 'story', upsertEntry(story, 'profil', 'Baru', '2026-12-09T10:00:00+07:00'))).toThrow(error);
			expect(spy).toHaveBeenCalledTimes(5);
		} finally {
			spy.mockRestore();
		}
		expect(fs.readFileSync(file, 'utf8')).toBe(before);
		expect(fs.existsSync(`${file}.tmp`)).toBe(false);
	});
});
