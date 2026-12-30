import { describe, expect, test } from 'bun:test';
import { createServer, type AddressInfo } from 'node:net';
import { createAgent, resolveAgentPaths, runCommand, tcp, type AgentDependencies } from '../src/lib/server/agent';

const playground = 'D:\\projects\\sibambo\\playground';
const briefRoot = 'D:\\projects\\sibambo\\outputs\\silabs-briefs';
const exe = 'D:\\tools\\Claude Code\\claude.exe';

function makeAgent({ cli = true, loggedIn = true, relay = true, editor = true, linked = true } = {}) {
	const runCalls: Parameters<AgentDependencies['run']>[] = [];
	const tcpCalls: Parameters<AgentDependencies['tcp']>[] = [];
	const reads: string[] = [];
	const deps: AgentDependencies = {
		run: (file, args, opts) => {
			runCalls.push([file, args, opts]);
			if (file === 'where.exe') return { status: 0, stdout: 'D:\\tools\\claude\r\n' + exe + '\r\n' };
			if (args[0] === '--version') return { status: cli ? 0 : 1, stdout: ' 2.1.337 (Claude Code)\r\nignored\r\n' };
			return { status: loggedIn ? 0 : 1 };
		},
		tcp: async (port, timeout) => { tcpCalls.push([port, timeout]); return port === 8765 ? relay : editor; },
		readFile: (file) => {
			reads.push(file);
			return JSON.stringify({ mcpServers: { sibambo: { env: {
				SIBAMBO_BRIEF_ROOT: linked ? briefRoot.toLowerCase() : 'D:\\other-briefs'
			} } } });
		},
		spawnConsole: () => { throw new Error('unexpected spawn'); }
	};
	return { deps, runCalls, tcpCalls, reads, agent: createAgent({
		deps, win: true, playground: () => playground, briefRoot: () => briefRoot
	}) };
}

describe('T7 agent status', () => {
	for (let mask = 0; mask < 32; mask++) {
		const [cli, loggedIn, relay, editor, linked] = [1, 2, 4, 8, 16].map((flag) => Boolean(mask & flag));
		test('CLI=' + cli + ', login=' + loggedIn + ', relay=' + relay + ', Editor=' + editor + ', linked=' + linked, async () => {
			const { agent } = makeAgent({ cli, loggedIn, relay, editor, linked });
			expect(await agent.status('claude-code')).toEqual({
				agent: 'claude-code',
				cli: { ok: cli, path: exe, version: cli ? '2.1.337 (Claude Code)' : null },
				login: cli && loggedIn ? 'ok' : 'no',
				stack: relay && editor,
				linked,
				ready: cli && loggedIn && relay && editor && linked
			});
		});
	}

	test('uses the exact probes, caches repeated reads, and refreshes on demand', async () => {
		const { agent, runCalls, tcpCalls, reads } = makeAgent();
		await agent.status('claude-code');
		await agent.status('claude-code');
		expect(runCalls).toEqual([
			['where.exe', ['claude'], { encoding: 'utf8', timeout: 5000 }],
			[exe, ['--version'], { encoding: 'utf8', timeout: 10000, shell: false }],
			[exe, ['auth', 'status'], { encoding: 'utf8', timeout: 10000, shell: false }]
		]);
		expect(tcpCalls).toEqual([[8765, 800], [5175, 800]]);
		expect(reads).toEqual([playground + '\\.mcp.json']);
		await agent.status('claude-code', true);
		expect(runCalls).toHaveLength(6);
		expect(tcpCalls).toHaveLength(4);
		expect(reads).toHaveLength(2);
	});

	test('antigravity uses its own exact probes, login exit code and MCP file', async () => {
		const { agent, runCalls, reads } = makeAgent();
		expect(await agent.status('antigravity')).toMatchObject({ agent: 'antigravity', login: 'ok', linked: true, ready: true });
		expect(runCalls).toEqual([
			['where.exe', ['agy'], { encoding: 'utf8', timeout: 5000 }],
			[exe, ['--version'], { encoding: 'utf8', timeout: 10000, shell: false }],
			[exe, ['login', '--status'], { encoding: 'utf8', timeout: 10000, shell: false }]
		]);
		expect(reads).toEqual([playground + '\\.agents\\mcp_config.json']);
		expect(await makeAgent({ loggedIn: false }).agent.status('antigravity')).toMatchObject({ login: 'no', ready: false });
	});

	test('each agent has its own cache and reads only its own MCP file', async () => {
		const { deps, runCalls, reads } = makeAgent();
		deps.readFile = (file) => {
			reads.push(file);
			const root = file.endsWith('mcp_config.json') ? briefRoot : 'D:\\other-briefs';
			return JSON.stringify({ mcpServers: { sibambo: { env: { SIBAMBO_BRIEF_ROOT: root } } } });
		};
		const agent = createAgent({ deps, win: true, playground: () => playground, briefRoot: () => briefRoot });
		expect(await agent.status('claude-code')).toMatchObject({ agent: 'claude-code', linked: false });
		expect(await agent.status('antigravity')).toMatchObject({ agent: 'antigravity', linked: true });
		expect(await agent.status('claude-code')).toMatchObject({ agent: 'claude-code', linked: false });
		expect(await agent.status('antigravity')).toMatchObject({ agent: 'antigravity', linked: true });
		expect(runCalls).toHaveLength(6);
		expect(reads).toEqual([playground + '\\.mcp.json', playground + '\\.agents\\mcp_config.json']);
	});

	test('a slow Claude command does not make an open port look closed', async () => {
		const server = createServer().listen(0, '127.0.0.1');
		await new Promise((resolve) => server.once('listening', resolve));
		let ticks = 0;
		const timer = setInterval(() => { ticks++; }, 20);
		try {
			const port = tcp((server.address() as AddressInfo).port, 200);
			const command = await runCommand(process.execPath, ['-e', 'setTimeout(() => process.exit(3), 600)'],
				{ encoding: 'utf8', timeout: 10_000 });
			expect(command.status).toBe(3);
			expect(ticks).toBeGreaterThan(5);
			expect(await port).toBe(true);
		} finally {
			clearInterval(timer);
			server.close();
		}
	});

	test('command results keep output and report a missing program', async () => {
		const options = { encoding: 'utf8', timeout: 10_000 } as const;
		expect(await runCommand(process.execPath, ['-e', 'console.log("ok")'], options)).toEqual({ status: 0, stdout: 'ok\n' });
		expect((await runCommand('sibambo-no-such-program', [], options)).status).toBeNull();
	});

	test('missing Claude and broken .mcp JSON both result in not ready', async () => {
		const deps = makeAgent().deps;
		deps.run = () => ({ status: 1, stdout: '' });
		deps.readFile = () => '{broken';
		const agent = createAgent({ deps, win: true, playground: () => playground, briefRoot: () => briefRoot });
		expect(await agent.status('claude-code')).toEqual({
			agent: 'claude-code', cli: { ok: false, path: null, version: null }, login: 'no', stack: true, linked: false, ready: false
		});
	});

	test('strict Windows config rejects C roots unless explicitly enabled', () => {
		const repoRoot = 'C:\\sibambo\\silabs-generator';
		expect(() => resolveAgentPaths({ repoRoot, platform: 'win32', env: {} })).toThrow('must not be on C:');
		expect(resolveAgentPaths({ repoRoot, platform: 'win32', env: { SIBAMBO_ALLOW_ANY_DRIVE: '1' } }))
			.toEqual({ playground: 'C:\\sibambo\\playground', editorRoot: 'C:\\sibambo\\sibambo-editor' });
		expect(resolveAgentPaths({ repoRoot: 'D:\\projects\\sibambo\\silabs-generator', platform: 'win32', env: {} }))
			.toEqual({ playground, editorRoot: 'D:\\projects\\sibambo\\sibambo-editor' });
	});
});
