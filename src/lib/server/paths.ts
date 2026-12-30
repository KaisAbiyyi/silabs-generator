// Where SILABS keeps its data (plan D9). Every default is inside the repository.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

/** The folder the design agent is started in; its MCP registration lives there. */
export function playgroundRoot(env: Record<string, string | undefined> = process.env, repo = repoRoot()): string {
	return path.resolve(env.SILABS_PLAYGROUND || path.join(dataRoot(env, repo), 'playground'));
}

export interface RootOptions {
	env?: Record<string, string | undefined>;
	platform?: NodeJS.Platform;
	/** repository root of silabs-generator */
	repoRoot?: string;
	exists?: (folder: string) => boolean;
}

/**
 * SILABS_BRIEF_ROOT, else the folder earlier installations used beside the repository (only when it is
 * already there, so existing briefs stay where they are), else `.silabs/briefs` inside the repository.
 */
export function resolveBriefRoot(opts: RootOptions = {}): string {
	const env = opts.env ?? process.env;
	const paths = (opts.platform ?? process.platform) === 'win32' ? path.win32 : path.posix;
	const repo = paths.resolve(opts.repoRoot ?? repoRoot());
	if (env.SILABS_BRIEF_ROOT) return paths.resolve(env.SILABS_BRIEF_ROOT);
	const earlier = paths.join(paths.dirname(repo), 'outputs', 'silabs-briefs');
	if ((opts.exists ?? fs.existsSync)(earlier)) return earlier;
	return paths.join(paths.resolve(env.SILABS_DATA_ROOT || paths.join(repo, '.silabs')), 'briefs');
}

let cached: string | null = null;
/** Resolved once at server start (hooks.server.ts init). */
export function briefRoot(): string {
	if (cached === null) cached = resolveBriefRoot();
	return cached;
}
