import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { BRIEF_ID } from './storage';

const MESSAGE = "Baca brief SILABS dengan read_brief('narrative'), lalu ikuti read_guide('design-process') sampai rumahnya selesai di Editor Sibambo.";

export class LaunchError extends Error {
	constructor(public status: 400 | 422, message: string) { super(message); }
}

export function safePath(p: string): string {
	if (!/^[A-Za-z]:\\[^"%^&|<>!\r\n]*$/.test(p) || /[^\x20-\x7e]/.test(p)) {
		throw new LaunchError(422, 'Path folder mengandung karakter yang tidak didukung');
	}
	return p;
}

interface Dependencies {
	mkdir: (folder: string) => void;
	write: (file: string, content: string) => void;
	rename: (from: string, to: string) => void;
	remove: (file: string) => void;
}

const real: Dependencies = {
	mkdir: (folder) => { fs.mkdirSync(folder, { recursive: true }); },
	write: (file, content) => fs.writeFileSync(file, content, { encoding: 'ascii', flag: 'wx' }),
	rename: fs.renameSync,
	remove: (file) => fs.rmSync(file, { force: true })
};

export function createLaunchScripts(root: string, deps: Dependencies = real) {
	function writeScript(name: string, lines: string[]) {
		const folder = path.join(root, '.launch');
		const file = path.join(folder, name + '.cmd');
		if (process.platform === 'win32') safePath(file);
		const temporary = file + '.' + randomUUID() + '.tmp';
		deps.mkdir(folder);
		try {
			deps.write(temporary, [...lines, ''].join('\r\n'));
			deps.rename(temporary, file);
		} catch (error) {
			deps.remove(temporary);
			throw error;
		}
		return file;
	}

	return {
		runClaude(briefId: string, playground: string, claudePath: string) {
			if (!BRIEF_ID.test(briefId)) throw new LaunchError(400, 'Brief tidak valid.');
			return writeScript('run-claude-' + briefId, [
				'@echo off', 'chcp 65001 >nul', 'title SILABS - Claude Code',
				'cd /d "' + safePath(playground) + '"', '"' + safePath(claudePath) + '" "' + MESSAGE + '"'
			]);
		},
		runAntigravity(briefId: string, playground: string, agyPath: string) {
			if (!BRIEF_ID.test(briefId)) throw new LaunchError(400, 'Brief tidak valid.');
			return writeScript('run-antigravity-' + briefId, [
				'@echo off', 'chcp 65001 >nul', 'title SILABS - Antigravity',
				'cd /d "' + safePath(playground) + '"', '"' + safePath(agyPath) + '" -i "' + MESSAGE + '"'
			]);
		},
		startEditor(editorRoot: string) {
			return writeScript('start-editor', [
				'@echo off', 'title Sibambo Editor', 'cd /d "' + safePath(editorRoot) + '"',
				'node tooling\\local-demo\\launch.mjs --brief-root "' + safePath(root) + '"'
			]);
		},
		login(claudePath: string) {
			return writeScript('login', [
				'@echo off', 'title Login Claude Code', '"' + safePath(claudePath) + '" auth login', 'pause'
			]);
		},
		loginAntigravity(agyPath: string) {
			return writeScript('login-antigravity', [
				'@echo off', 'title Login Antigravity', '"' + safePath(agyPath) + '" login', 'pause'
			]);
		}
	};
}
