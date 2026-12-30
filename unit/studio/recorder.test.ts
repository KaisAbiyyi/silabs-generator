// Ported from sibambo-bomc-builder tests/test_recorder.py. The D:-only cases are gone with that rule.
import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Recorder } from '../../src/lib/server/studio/recorder';

let root: string;
beforeEach(() => { root = fs.mkdtempSync(path.join(os.tmpdir(), 'silabs-rec-')); });
afterEach(() => { fs.rmSync(root, { recursive: true, force: true }); });

const files = () => (fs.readdirSync(root, { recursive: true }) as string[]).filter((name) => name.endsWith('.jsonl')).map((name) => path.join(root, name));
const rows = (file: string) => fs.readFileSync(file, 'utf8').trim().split('\n').map((line) => JSON.parse(line));

describe('Recorder', () => {
	test('nested secrets are redacted and sessions number their rows independently', () => {
		const recorder = new Recorder(root);
		for (const session of ['a'.repeat(32), 'b'.repeat(32), 'a'.repeat(32)]) {
			recorder.append('codex', session, 'describe_scene', { nested: [{ Authorization: 'private', ticketValue: 'private' }], text: 'safe' },
				{ ok: true, result: { accessToken: 'private', revision: 3 } }, 1.25);
		}
		expect(files()).toHaveLength(2);
		const first = files().find((file) => file.includes('aaaaaaaa'))!;
		expect(rows(first).map((row) => row.seq)).toEqual([1, 2]);
		expect(rows(first)[0]).toMatchObject({ revision: 3, ms: 1.25, args: { nested: [{ Authorization: '[redacted]' }] }, result: { accessToken: '[redacted]' } });
		expect(rows(first)[0].t).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}[+-]\d\d:\d\d$/);
		expect(fs.readFileSync(first, 'utf8')).not.toContain('private');
	});

	test('a picture is stored only as its hash', () => {
		const image = 'QUJD'.repeat(1000);
		new Recorder(root).append('claude', 'a'.repeat(32), 'render_view', {}, { ok: true, result: { revision: 9, bytes: 3000, image } }, 1);
		const [row] = rows(files()[0]);
		expect(row.result.image).toMatch(/^sha256\(base64\):[0-9a-f]{64}$/);
		expect(fs.readFileSync(files()[0], 'utf8')).not.toContain('QUJDQUJD');
	});

	test('the size cap writes one marker and then stops', () => {
		const recorder = new Recorder(root, 600);
		for (let i = 0; i < 10; i++) recorder.append('codex', 'a'.repeat(32), 'measure', { a: 'x'.repeat(200) }, { ok: true, result: {} }, 0);
		const all = rows(files()[0]);
		expect(all.at(-1)).toEqual({ truncated: true });
		expect(all.filter((row) => row.truncated)).toHaveLength(1);
	});

	test('an IO failure warns once per session and never throws', () => {
		const file = path.join(root, 'file');
		fs.writeFileSync(file, 'not a directory');
		const warn = spyOn(console, 'warn').mockImplementation(() => {});
		try {
			const recorder = new Recorder(file);
			for (let i = 0; i < 3; i++) recorder.append('codex', 'a'.repeat(32), 'measure', {}, { ok: true, result: {} }, 0);
			expect(warn).toHaveBeenCalledTimes(1);
		} finally {
			warn.mockRestore();
		}
	});

	test('unsafe identities never write', () => {
		const recorder = new Recorder(root);
		recorder.append('../escape', 'a'.repeat(32), 'measure', {}, { ok: true, result: {} }, 0);
		recorder.append('codex', '../../escape', 'measure', {}, { ok: true, result: {} }, 0);
		expect(fs.readdirSync(root)).toEqual([]);
	});
});
