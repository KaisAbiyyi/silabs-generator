import { execFile, spawn, type SpawnOptions } from 'node:child_process';
import fs from 'node:fs';
import { connect } from 'node:net';
import path from 'node:path';
import type { AgentId } from '../agents';
import readyFixture from '../../../fixtures/agent/ready.json';
import { LaunchError, safePath } from './launchScripts';
import { briefRoot, C_DRIVE_MESSAGE, repoRoot, type RootOptions } from './paths';

export interface AgentStatus {
	agent: AgentId;
	cli: { ok: boolean; version: string | null; path: string | null };
	login: 'ok' | 'no' | 'unknown';
	stack: boolean;
	linked: boolean;
	ready: boolean;
}

// Fixed per-agent probes; the client only ever picks one of these keys.
const PROBES: Record<AgentId, { command: string; loginArgs: string[]; mcpFile: string[] }> = {
	'claude-code': { command: 'claude', loginArgs: ['auth', 'status'], mcpFile: ['.mcp.json'] },
	antigravity: { command: 'agy', loginArgs: ['login', '--status'], mcpFile: ['.agents', 'mcp_config.json'] }
};

interface CommandResult {
	status: number | null;
	stdout?: string | null;
}

export interface AgentDependencies {
	run: (file: string, args: string[], options: { encoding: 'utf8'; timeout: number; shell?: boolean }) =>
		CommandResult | Promise<CommandResult>;
	tcp: (port: number, timeout: number) => Promise<boolean>;
	readFile: (file: string) => string;
	spawnConsole: (file: string, args: string[], options: SpawnOptions) => void | Promise<void>;
}

export function tcp(port: number, timeout: number): Promise<boolean> {
	return new Promise((resolve) => {
		const socket = connect({ host: '127.0.0.1', port });
		const done = (open: boolean) => { socket.destroy(); resolve(open); };
		socket.setTimeout(timeout);
		socket.once('connect', () => done(true));
		socket.once('timeout', () => done(false));
		socket.once('error', () => done(false));
	});
}

// Must stay asynchronous: a blocked event loop makes the parallel port checks time out and report a running Editor as off.
export function runCommand(...[file, args, options]: Parameters<AgentDependencies['run']>): Promise<CommandResult> {
	return new Promise((resolve) => {
		const child = execFile(file, args, options, (error, stdout) => {
			const status = error ? (typeof error.code === 'number' ? error.code : null) : 0;
			resolve({ status, stdout });
		});
		child.stdin?.end();
	});
}

const real: AgentDependencies = {
	run: (file, args, options) => {
		if (!options.shell) return runCommand(file, args, options);
		// cmd.exe requires explicit quotes around a batch file on a path with spaces.
		try { return runCommand('"' + safePath(file) + '"', args, options); }
		catch (error) {
			if (error instanceof LaunchError) return { status: null };
			throw error;
		}
	},
	tcp,
	readFile: (file) => fs.readFileSync(file, 'utf8'),
	spawnConsole: (file, args, options) => new Promise((resolve, reject) => {
		const child = spawn(file, args, options);
		child.once('error', reject);
		child.once('spawn', resolve);
		child.unref();
	})
};

export function resolveAgentPaths(options: RootOptions = {}) {
	const env = options.env ?? process.env;
	const win = (options.platform ?? process.platform) === 'win32';
	const paths = win ? path.win32 : path.posix;
	const workspace = paths.dirname(paths.resolve(options.repoRoot ?? repoRoot()));
	const strict = win && env.SIBAMBO_ALLOW_ANY_DRIVE !== '1';
	const playground = paths.resolve(env.SILABS_PLAYGROUND ||
		(strict ? 'D:\\projects\\sibambo\\playground' : paths.join(workspace, 'playground')));
	const editorRoot = paths.resolve(env.SILABS_EDITOR_ROOT || paths.join(workspace, 'sibambo-editor'));
	if (strict && [playground, editorRoot].some((folder) => /^c:/i.test(folder))) {
		throw new Error(C_DRIVE_MESSAGE);
	}
	return { playground, editorRoot };
}

interface AgentOptions {
	deps: AgentDependencies;
	win: boolean;
	playground: () => string;
	briefRoot: () => string;
	fixtureStatus?: (agentId: AgentId) => AgentStatus;
}

export function createAgent({ deps, win, playground, briefRoot, fixtureStatus }: AgentOptions) {
	const paths = win ? path.win32 : path.posix;
	const cache = new Map<AgentId, { until: number; result: Promise<AgentStatus> }>();

	async function resolveCli(command: string): Promise<string | null> {
		const result = await deps.run(win ? 'where.exe' : 'which', [command], { encoding: 'utf8', timeout: 5000 });
		const lines = result.status === 0 ? (result.stdout ?? '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean) : [];
		return (win && lines.find((line) => /\.(exe|cmd)$/i.test(line))) || lines[0] || null;
	}

	async function cliVersion(file: string): Promise<string | null> {
		const result = await cliCommand(file, ['--version']);
		return result.status === 0 ? (result.stdout ?? '').trim().split(/\r?\n/, 1)[0] : null;
	}

	async function loggedIn(file: string, args: string[]): Promise<AgentStatus['login']> {
		const result = await cliCommand(file, args);
		return result.status === 0 ? 'ok' : 'no';
	}

	function cliCommand(file: string, args: string[]) {
		return deps.run(file, args, { encoding: 'utf8', timeout: 10000, shell: /\.cmd$/i.test(file) });
	}

	async function stackUp(): Promise<boolean> {
		const ports = await Promise.all([deps.tcp(8765, 800), deps.tcp(5175, 800)]);
		return ports.every(Boolean);
	}

	function mcpLinked(mcpFile: string[]): boolean {
		try {
			const config = JSON.parse(deps.readFile(paths.join(playground(), ...mcpFile)));
			const linked = config?.mcpServers?.sibambo?.env?.SIBAMBO_BRIEF_ROOT;
			if (typeof linked !== 'string' || !linked) return false;
			const normalize = (folder: string) => win ? paths.resolve(folder).toLowerCase() : paths.resolve(folder);
			return normalize(linked) === normalize(briefRoot());
		} catch {
			return false;
		}
	}

	async function probe(agentId: AgentId): Promise<AgentStatus> {
		if (fixtureStatus) return fixtureStatus(agentId);
		const { command, loginArgs, mcpFile } = PROBES[agentId];
		const stackCheck = stackUp();
		const file = await resolveCli(command);
		const version = file ? await cliVersion(file) : null;
		const cli = { ok: version !== null, version, path: file };
		const login = cli.ok && file ? await loggedIn(file, loginArgs) : 'no';
		const linked = mcpLinked(mcpFile);
		const stack = await stackCheck;
		return { agent: agentId, cli, login, stack, linked, ready: cli.ok && login !== 'no' && stack && linked };
	}

	function status(agentId: AgentId, fresh = false): Promise<AgentStatus> {
		const cached = cache.get(agentId);
		if (!fresh && cached && cached.until > Date.now()) return cached.result;
		const entry = { until: Infinity, result: probe(agentId) };
		cache.set(agentId, entry);
		void entry.result.then(
			() => { entry.until = Date.now() + 10_000; },
			() => { if (cache.get(agentId) === entry) cache.delete(agentId); }
		);
		return entry.result;
	}

	return { status, spawnConsole: deps.spawnConsole };
}

const fake = process.env.SILABS_FAKE_AGENT === '1';
const fixture = readyFixture as AgentStatus;
const fakeFile = (name: string) => path.join(briefRoot(), '.launch', name);

export const agent = createAgent({
	deps: fake ? {
		...real,
		run: () => { throw new Error('CLI probe is disabled in fake agent mode'); },
		tcp: async () => { throw new Error('TCP probe is disabled in fake agent mode'); },
		spawnConsole: (file, args, options) => fs.writeFileSync(
			fakeFile('fake-spawn.json'), JSON.stringify({ file, args, options }), 'utf8'
		)
	} : real,
	win: process.platform === 'win32',
	playground: () => resolveAgentPaths().playground,
	briefRoot,
	fixtureStatus: fake ? (agentId) => ({
		...(fs.existsSync(fakeFile('fake-status.json'))
			? JSON.parse(real.readFile(fakeFile('fake-status.json'))) as AgentStatus
			: fixture),
		agent: agentId
	}) : undefined
});

export const agentSupportsConsole = process.platform === 'win32' || fake;
export const agentPaths = fake ? () => ({
	playground: 'D:\\projects\\sibambo\\playground',
	editorRoot: 'D:\\projects\\sibambo\\sibambo-editor'
}) : resolveAgentPaths;
