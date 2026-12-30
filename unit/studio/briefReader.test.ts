// Ported from sibambo-bomc-builder tests/test_brief_reader.py.
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { briefResult, readBrief, SNAPSHOT_TEXT } from '../../src/lib/server/studio/briefReader';

const ID = 'b-20261209-101500-ab12';
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]), Buffer.from('IHDR'), Buffer.alloc(32)]);
const NARRATIVE = '# Brief desain — Rumah contoh\n\n## 1. Cerita pemilik (kata-kata asli)\n> langsung adem\n';
const PARTS: Record<string, [string, string]> = {
	profile: ['occupant-profile.json', 'occupant-profile-v1'], site: ['site-context.json', 'site-context-v1'],
	program: ['room-program.json', 'room-program-v1'], story: ['owner-story.json', 'owner-story-v1'], summary: ['brief-summary.json', 'brief-summary-v1']
};

let root: string;
let extra: string[];
beforeEach(() => { root = fs.mkdtempSync(path.join(os.tmpdir(), 'silabs-brief-')); extra = [root]; });
afterEach(() => { for (const folder of extra) fs.rmSync(folder, { recursive: true, force: true }); });

function makeBrief(folder = root, options: { parts?: string[]; snapshot?: boolean; narrative?: boolean; id?: string } = {}) {
	const { parts = Object.keys(PARTS), snapshot = true, narrative = true, id = ID } = options;
	const dir = path.join(folder, id);
	fs.mkdirSync(dir, { recursive: true });
	fs.writeFileSync(path.join(dir, 'brief.json'), JSON.stringify({ schemaVersion: 'brief-v1', briefId: id, createdAt: '2026-12-09T10:15:00+07:00' }));
	for (const name of parts) fs.writeFileSync(path.join(dir, PARTS[name][0]), JSON.stringify({ schemaVersion: PARTS[name][1], dataClass: 'dummy', marker: `${name}-content` }));
	if (narrative) fs.writeFileSync(path.join(dir, 'design-brief.md'), NARRATIVE);
	if (snapshot) fs.writeFileSync(path.join(dir, 'site-snapshot.png'), PNG);
	fs.writeFileSync(path.join(folder, 'active.json'), JSON.stringify({ schemaVersion: 'brief-active-v1', briefId: id, activatedAt: '2026-12-09T10:20:00+07:00' }));
	return dir;
}

const code = (reply: ReturnType<typeof readBrief>) => (reply.ok ? 'ok' : reply.error.code);
const result = (reply: ReturnType<typeof readBrief>) => (reply.ok && 'result' in reply ? reply.result as any : undefined);

describe('read_brief', () => {
	test('a missing root is unavailable and an unknown part is refused first', () => {
		expect(code(readBrief(''))).toBe('BRIEF_UNAVAILABLE');
		expect(code(readBrief(path.join(root, 'nope')))).toBe('BRIEF_UNAVAILABLE');
		expect(code(readBrief('', 'everything'))).toBe('INVALID_REQUEST');
		expect(code(readBrief(root, 'constructor'))).toBe('INVALID_REQUEST');
	});

	test('no active.json is unavailable and retryable', () => {
		const reply = readBrief(root);
		expect(code(reply)).toBe('BRIEF_UNAVAILABLE');
		expect(!reply.ok && [reply.error.retryable, reply.error.message.includes('Mulai desain')]).toEqual([true, true]);
	});

	test('index and every JSON part, without any absolute path', () => {
		makeBrief(root, { parts: ['profile', 'site', 'program'], snapshot: false, narrative: false });
		const index = result(readBrief(root));
		expect(index).toMatchObject({ briefId: ID, createdAt: '2026-12-09T10:15:00+07:00', activatedAt: '2026-12-09T10:20:00+07:00' });
		expect(index.parts).toEqual({ narrative: 'missing', profile: 'present', site: 'present', program: 'present', story: 'missing', summary: 'missing', snapshot: 'missing' });
		for (const name of ['profile', 'site', 'program']) {
			const part = result(readBrief(root, name));
			expect(part).toMatchObject({ part: name, document: { marker: `${name}-content` } });
			expect(JSON.parse(part.text).schemaVersion).toBe(PARTS[name][1]);
		}
		expect(code(readBrief(root, 'summary'))).toBe('NOT_FOUND');
		expect(code(readBrief(root, 'snapshot'))).toBe('NOT_FOUND');
		const roots = [root, root.replaceAll('\\', '/'), root.replaceAll('\\', '\\\\')];
		for (const name of ['index', 'narrative', 'profile', 'site', 'program', 'story', 'summary', 'snapshot', 'bogus']) {
			const blob = JSON.stringify(briefResult(readBrief(root, name)));
			for (const folder of roots) expect(blob).not.toContain(folder);
		}
		expect(briefResult(readBrief(root, 'profile')).isError).toBe(false);
	});

	test('bad id, wrong schema, oversize and broken JSON are invalid and leak no content', () => {
		const dir = makeBrief();
		const active = path.join(root, 'active.json');
		for (const body of [{ schemaVersion: 'brief-active-v1', briefId: '../x' }, { schemaVersion: 'brief-active-v2', briefId: ID },
			{ schemaVersion: 'brief-active-v1', briefId: 'b-20261209-101500-AB12' }]) {
			fs.writeFileSync(active, JSON.stringify(body));
			expect(code(readBrief(root))).toBe('BRIEF_INVALID');
		}
		fs.writeFileSync(active, 'not json');
		expect(code(readBrief(root))).toBe('BRIEF_INVALID');
		fs.writeFileSync(active, JSON.stringify({ schemaVersion: 'brief-active-v1', briefId: ID }));

		fs.writeFileSync(path.join(dir, 'occupant-profile.json'), JSON.stringify({ schemaVersion: 'site-context-v1', marker: 'secret-profile' }));
		const profile = readBrief(root, 'profile');
		expect(code(profile)).toBe('BRIEF_INVALID');
		expect(JSON.stringify(profile)).not.toContain('secret-profile');
		fs.writeFileSync(path.join(dir, 'site-context.json'), `{"schemaVersion": "site-context-v1", "pad": "${'x'.repeat(256 * 1024)}"}`);
		const site = readBrief(root, 'site');
		expect(code(site)).toBe('BRIEF_INVALID');
		expect(JSON.stringify(site)).not.toContain('xxxx');
		fs.writeFileSync(path.join(dir, 'room-program.json'), '{broken');
		expect(code(readBrief(root, 'program'))).toBe('BRIEF_INVALID');
	});

	test('a linked brief folder is invalid and leaks no content', () => {
		makeBrief();
		const other = fs.mkdtempSync(path.join(os.tmpdir(), 'silabs-other-'));
		extra.push(other);
		const id = 'b-20261209-101500-cd34';
		const target = makeBrief(other, { id });
		// A junction works on Windows without the symlink privilege; it is the same escape attempt.
		fs.symlinkSync(target, path.join(root, id), 'junction');
		fs.writeFileSync(path.join(root, 'active.json'), JSON.stringify({ schemaVersion: 'brief-active-v1', briefId: id }));
		const reply = readBrief(root, 'profile');
		expect(code(reply)).toBe('BRIEF_INVALID');
		expect(JSON.stringify(reply)).not.toContain('profile-content');
	});

	test('the snapshot is image content; anything else than PNG is invalid', () => {
		const dir = makeBrief();
		const answer = briefResult(readBrief(root, 'snapshot'));
		expect(answer.isError).toBe(false);
		expect(answer.content[0]).toEqual({ type: 'image', data: PNG.toString('base64'), mimeType: 'image/png' });
		expect(answer.content[1]).toEqual({ type: 'text', text: SNAPSHOT_TEXT });
		expect(answer.structuredContent).toEqual({ ok: true, part: 'snapshot', mimeType: 'image/png', bytes: PNG.length });
		fs.writeFileSync(path.join(dir, 'site-snapshot.png'), 'GIF89a' + '\0'.repeat(20));
		expect(code(readBrief(root, 'snapshot'))).toBe('BRIEF_INVALID');
		expect(briefResult(readBrief(root, 'snapshot')).isError).toBe(true);
	});

	test('the narrative is plain text with no copy in the structured part', () => {
		const dir = makeBrief();
		const answer = briefResult(readBrief(root, 'narrative'));
		expect(answer.content).toEqual([{ type: 'text', text: NARRATIVE }]);
		expect(answer.structuredContent).toEqual({ ok: true, part: 'narrative', bytes: Buffer.byteLength(NARRATIVE) });
		expect(result(readBrief(root)).parts.narrative).toBe('present');
		fs.writeFileSync(path.join(dir, 'design-brief.md'), 'x'.repeat(64 * 1024));
		expect(code(readBrief(root, 'narrative'))).toBe('ok');
	});

	test('a narrative that is missing, too large or not UTF-8', () => {
		const dir = makeBrief(root, { narrative: false });
		expect(code(readBrief(root, 'narrative'))).toBe('NOT_FOUND');
		for (const data of [Buffer.from('x'.repeat(64 * 1024 + 1)), Buffer.from([0x73, 0x65, 0x63, 0x72, 0x65, 0x74, 0x2d, 0xff, 0xfe])]) {
			fs.writeFileSync(path.join(dir, 'design-brief.md'), data);
			const reply = readBrief(root, 'narrative');
			expect(code(reply)).toBe('BRIEF_INVALID');
			expect(JSON.stringify(reply)).not.toContain('secret-');
		}
	});

	test('room program v1 and v2 are accepted and the story is served', () => {
		const dir = makeBrief();
		for (const version of ['room-program-v1', 'room-program-v2']) {
			fs.writeFileSync(path.join(dir, 'room-program.json'), JSON.stringify({ schemaVersion: version }));
			expect(result(readBrief(root, 'program')).document.schemaVersion).toBe(version);
		}
		fs.writeFileSync(path.join(dir, 'room-program.json'), JSON.stringify({ schemaVersion: 'room-program-v3' }));
		expect(code(readBrief(root, 'program'))).toBe('BRIEF_INVALID');
		expect(result(readBrief(root, 'story')).document.marker).toBe('story-content');
	});
});
