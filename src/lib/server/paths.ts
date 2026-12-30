// Brief root resolution (plan D10, C-STO).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const DEFAULT_BRIEF_ROOT_WIN = 'D:\\projects\\sibambo\\outputs\\silabs-briefs';
export const C_DRIVE_MESSAGE = 'Brief root must not be on C: — set SIBAMBO_ALLOW_ANY_DRIVE=1 on a machine where this rule does not apply';

/** Repository root of silabs-generator: walk up from this module (works in dev and in build/). */
export function repoRoot(): string {
	let dir = path.dirname(fileURLToPath(import.meta.url));
	for (let i = 0; i < 8; i++) {
		const pkg = path.join(dir, 'package.json');
		if (fs.existsSync(pkg)) {
			try { if (JSON.parse(fs.readFileSync(pkg, 'utf8')).name === 'silabs-generator') return dir; } catch { /* keep walking */ }
		}
		const up = path.dirname(dir);
		if (up === dir) break;
		dir = up;
	}
	return process.cwd();
}

/** SILABS's own data (run file, recordings, and by default briefs and the agent's playground). */
export function dataRoot(env: Record<string, string | undefined> = process.env, repo = repoRoot()): string {
	return path.resolve(env.SILABS_DATA_ROOT || path.join(repo, '.silabs'));
}

export interface RootOptions {
	env?: Record<string, string | undefined>;
	platform?: NodeJS.Platform;
	/** repository root of silabs-generator; workspace = its parent */
	repoRoot?: string;
}

export function resolveBriefRoot(opts: RootOptions = {}): string {
	const env = opts.env ?? process.env;
	const platform = opts.platform ?? process.platform;
	const repo = opts.repoRoot ?? repoRoot();
	const anyDrive = env.SIBAMBO_ALLOW_ANY_DRIVE === '1';
	const win = platform === 'win32';
	let root: string;
	if (env.SILABS_BRIEF_ROOT) root = env.SILABS_BRIEF_ROOT;
	else if (win && !anyDrive) root = DEFAULT_BRIEF_ROOT_WIN;
	else if (win) root = path.win32.join(path.win32.dirname(path.win32.resolve(repo)), 'outputs', 'silabs-briefs');
	else root = path.posix.join(path.posix.dirname(path.posix.resolve(repo)), 'outputs', 'silabs-briefs');
	if (win) {
		root = path.win32.resolve(root);
		if (!anyDrive && /^c:/i.test(root)) throw new Error(C_DRIVE_MESSAGE);
	}
	return root;
}

let cached: string | null = null;
/** Resolved once at server start (hooks.server.ts init); a bad root stops the server. */
export function briefRoot(): string {
	if (cached === null) cached = resolveBriefRoot();
	return cached;
}
