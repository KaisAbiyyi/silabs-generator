import { execFile, spawn, type SpawnOptions } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { AgentId } from '../agents';
import readyFixture from '../../../fixtures/agent/ready.json';
import { LaunchError, safePath } from './launchScripts';
import { briefRoot } from './paths';
import { SERVER_NAME } from './studio/register';
import { globalServer, registerClient } from './studio/state';

export interface AgentStatus {
	agent: AgentId;
	cli: { ok: boolean; version: string | null; path: string | null };
	login: 'ok' | 'no' | 'unknown';
	/** SILABS's MCP server is registered for this agent in the playground. */
	linked: boolean;
	ready: boolean;
}

// Fixed per-agent probes; the client only ever picks one of these keys.
const PROBES: Record<AgentId, { command: string; loginArgs: string[] }> = {
	'claude-code': { command: 'claude', loginArgs: ['auth', 'status'] },
	antigravity: { command: 'agy', loginArgs: ['login', '--status'] }
};

interface CommandResult {
	status: number | null;
	stdout?: string | null;
}

export interface AgentDependencies {
	run: (file: string, args: string[], options: { encoding: 'utf8'; timeout: number; shell?: boolean }) =>
		CommandResult | Promise<CommandResult>;
	spawnConsole: (file: string, args: string[], options: SpawnOptions) => void | Promise<void>;
}

// Must stay asynchronous: a CLI probe takes seconds and the event loop also serves the Studio tab.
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
	spawnConsole: (file, args, options) => new Promise((resolve, reject) => {
		const child = spawn(file, args, options);
		child.once('error', reject);
		child.once('spawn', resolve);
		child.unref();
	})
};

interface AgentOptions {
	deps: AgentDependencies;
	win: boolean;
	/** Writes the MCP registration; throws when the playground cannot be written. */
	register: (agentId: AgentId) => void;
	fixtureStatus?: (agentId: AgentId) => AgentStatus;
	/** The server entry for Antigravity's own, computer-wide settings. */
	server?: typeof globalServer;
}

export function createAgent({ deps, win, register, fixtureStatus, server = globalServer }: AgentOptions) {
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

	function linked(agentId: AgentId): boolean {
		try {
			register(agentId);
			return true;
		} catch (error) {
			console.warn(`[silabs-generator] registration for ${agentId} failed: ${error instanceof Error ? error.message : error}`);
			return false;
		}
	}

	async function probe(agentId: AgentId): Promise<AgentStatus> {
		if (fixtureStatus) return fixtureStatus(agentId);
		const { command, loginArgs } = PROBES[agentId];
		const file = await resolveCli(command);
		const version = file ? await cliVersion(file) : null;
		const cli = { ok: version !== null, version, path: file };
		const login = cli.ok && file ? await loggedIn(file, loginArgs) : 'no';
		const registered = linked(agentId);
		return { agent: agentId, cli, login, linked: registered, ready: cli.ok && login !== 'no' && registered };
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

	/**
	 * Adds SILABS to Antigravity's computer-wide MCP settings with its own command, for installations
	 * that do not load the playground's file. Only ever done when the owner asks for it.
	 */
	async function linkGlobally(): Promise<boolean> {
		const { cli } = await status('antigravity');
		if (!cli.ok || !cli.path) return false;
		const { command, args, env } = server();
		const shell = /\.cmd$/i.test(cli.path);
		const parts = ['mcp', 'add', ...Object.entries(env).flatMap(([key, value]) => ['--env', `${key}=${value}`]), SERVER_NAME, '--', command, ...args];
		// cmd.exe joins the parts into one line, so a path with spaces needs its own quotes.
		const quoted = shell ? parts.map((part) => (part.includes(' ') ? `"${part}"` : part)) : parts;
		if (shell && /["%^&|<>!\r\n]/.test(parts.join(''))) return false;
		return (await deps.run(cli.path, quoted, { encoding: 'utf8', timeout: 20000, shell })).status === 0;
	}

	return { status, linkGlobally, spawnConsole: deps.spawnConsole };
}

const fake = process.env.SILABS_FAKE_AGENT === '1';
const fixture = readyFixture as AgentStatus;
const fakeFile = (name: string) => path.join(briefRoot(), '.launch', name);
const readFake = (name: string) => JSON.parse(fs.readFileSync(fakeFile(name), 'utf8')) as AgentStatus;

export const agent = createAgent({
	deps: fake ? {
		run: (file, args) => {
			if (args[0] !== 'mcp') throw new Error('CLI probe is disabled in fake agent mode');
			fs.mkdirSync(path.dirname(fakeFile('fake-link.json')), { recursive: true });
			fs.writeFileSync(fakeFile('fake-link.json'), JSON.stringify({ file, args }), 'utf8');
			return { status: 0 };
		},
		spawnConsole: (file, args, options) => fs.writeFileSync(
			fakeFile('fake-spawn.json'), JSON.stringify({ file, args, options }), 'utf8'
		)
	} : real,
	win: process.platform === 'win32',
	register: registerClient,
	fixtureStatus: fake ? (agentId) => ({
		...(fs.existsSync(fakeFile('fake-status.json')) ? readFake('fake-status.json') : fixture),
		agent: agentId
	}) : undefined
});

export const agentSupportsConsole = process.platform === 'win32' || fake;
