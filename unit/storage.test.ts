import { describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import path from 'node:path';
import { activate, briefDir, createBrief, deleteBrief, StorageError, writePart, writeSnapshot } from '../src/lib/server/storage';
import { buildProfile } from '../src/lib/onboarding/signals';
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
