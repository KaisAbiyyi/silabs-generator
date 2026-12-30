import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createLaunchScripts, LaunchError, safePath } from '../src/lib/server/launchScripts';

const id = 'b-20261209-080000-abcd';
const playground = 'D:\\Sibambo Projects\\playground';
const cli = 'D:\\tools\\Claude Code\\claude.exe';
const editor = 'D:\\Sibambo Projects\\sibambo-editor';

describe('T8 atomic ASCII launch scripts', () => {
	let root: string;
	beforeEach(() => { root = fs.mkdtempSync(path.join(os.tmpdir(), 'silabs-launch-')); });
	afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

	test('run, login, and start-editor scripts have byte-exact CRLF content', () => {
		const scripts = createLaunchScripts(root);
		expect(scripts.runClaude(id, playground, cli)).toBe(path.join(root, '.launch', 'run-claude-' + id + '.cmd'));
		expect(scripts.login(cli)).toBe(path.join(root, '.launch', 'login.cmd'));
		// Emulate an equally valid Windows brief root when the checks run on Linux.
		const startRoot = process.platform === 'win32' ? root : 'D:\\silabs-briefs';
		const captured = new Map<string, string>();
		const start = createLaunchScripts(startRoot, {
			mkdir: () => {},
			write: (file, body) => { captured.set(file, body); },
			rename: (from, to) => { captured.set(to, captured.get(from)!); captured.delete(from); },
			remove: (file) => { captured.delete(file); }
		}).startEditor(editor);
		const expected = (lines: string[]) => Buffer.from([...lines, ''].join('\r\n'), 'ascii');
		expect(fs.readFileSync(path.join(root, '.launch', 'run-claude-' + id + '.cmd'))).toEqual(expected([
			'@echo off', 'chcp 65001 >nul', 'title SILABS - Claude Code',
			'cd /d "D:\\Sibambo Projects\\playground"',
			'"D:\\tools\\Claude Code\\claude.exe" "Baca brief SILABS dengan read_brief(\'narrative\'), lalu ikuti read_guide(\'design-process\') sampai rumahnya selesai di Editor Sibambo."'
		]));
		expect(fs.readFileSync(path.join(root, '.launch', 'login.cmd'))).toEqual(expected([
			'@echo off', 'title Login Claude Code', '"D:\\tools\\Claude Code\\claude.exe" auth login', 'pause'
		]));
		expect(Buffer.from(captured.get(start)!, 'utf8')).toEqual(expected([
			'@echo off', 'title Sibambo Editor', 'cd /d "D:\\Sibambo Projects\\sibambo-editor"',
			'node tooling\\local-demo\\launch.mjs --brief-root "' + startRoot + '"'
		]));
		expect(fs.readdirSync(path.join(root, '.launch')).sort()).toEqual(['login.cmd', 'run-claude-' + id + '.cmd']);
		expect([...captured.keys()]).toEqual([start]);
	});

	test('antigravity run and login scripts are byte-exact and never skip permissions', () => {
		const scripts = createLaunchScripts(root);
		const agy = 'D:\\tools\\Anti Gravity\\agy.exe';
		const run = scripts.runAntigravity(id, playground, agy);
		const login = scripts.loginAntigravity(agy);
		expect(run).toBe(path.join(root, '.launch', 'run-antigravity-' + id + '.cmd'));
		expect(login).toBe(path.join(root, '.launch', 'login-antigravity.cmd'));
		const expected = (lines: string[]) => Buffer.from([...lines, ''].join('\r\n'), 'ascii');
		expect(fs.readFileSync(run)).toEqual(expected([
			'@echo off', 'chcp 65001 >nul', 'title SILABS - Antigravity',
			'cd /d "D:\\Sibambo Projects\\playground"',
			'"D:\\tools\\Anti Gravity\\agy.exe" -i "Baca brief SILABS dengan read_brief(\'narrative\'), lalu ikuti read_guide(\'design-process\') sampai rumahnya selesai di Editor Sibambo."'
		]));
		expect(fs.readFileSync(login)).toEqual(expected([
			'@echo off', 'title Login Antigravity', '"D:\\tools\\Anti Gravity\\agy.exe" login', 'pause'
		]));
		expect(fs.readFileSync(run, 'ascii') + fs.readFileSync(login, 'ascii')).not.toContain('--dangerously');
		expect(() => scripts.runAntigravity('../escape', playground, agy)).toThrow(LaunchError);
	});

	for (const invalid of ['D:\\try&again', 'D:\\caf\u00e9', 'D:\\%TEMP%', 'D:\\line\nbreak']) {
		test('rejects ' + JSON.stringify(invalid) + ' and writes nothing', () => {
			expect(() => safePath(invalid)).toThrow(new LaunchError(422, 'Path folder mengandung karakter yang tidak didukung'));
			try { createLaunchScripts(root).runClaude(id, invalid, cli); }
			catch (error) { expect(error).toMatchObject({ status: 422 }); }
			expect(fs.existsSync(path.join(root, '.launch'))).toBe(false);
		});
	}
	test('rejects a malformed brief id before constructing the script name', () => {
		expect(() => createLaunchScripts(root).runClaude('../escape', playground, cli)).toThrow(LaunchError);
		expect(fs.existsSync(path.join(root, '.launch'))).toBe(false);
	});
});
