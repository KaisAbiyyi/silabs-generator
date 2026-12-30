import { describe, expect, test } from 'bun:test';
import { createAgent, runCommand, type AgentDependencies } from '../src/lib/server/agent';

const exe = 'D:\\tools\\Claude Code\\claude.exe';

function makeAgent({ cli = true, loggedIn = true, registered = true } = {}) {
	const runCalls: Parameters<AgentDependencies['run']>[] = [];
	const registrations: string[] = [];
	const deps: AgentDependencies = {
		run: (file, args, opts) => {
			runCalls.push([file, args, opts]);
			if (file === 'where.exe') return { status: 0, stdout: 'D:\\tools\\claude\r\n' + exe + '\r\n' };
			if (args[0] === '--version') return { status: cli ? 0 : 1, stdout: ' 2.1.337 (Claude Code)\r\nignored\r\n' };
			return { status: loggedIn ? 0 : 1 };
		},
		spawnConsole: () => { throw new Error('unexpected spawn'); }
	};
	const register = (agentId: string) => {
		registrations.push(agentId);
		if (!registered) throw new Error('unreadable settings');
	};
	return { deps, register, runCalls, registrations, agent: createAgent({ deps, win: true, register }) };
}

describe('T7 agent status', () => {
	for (let mask = 0; mask < 8; mask++) {
		const [cli, loggedIn, registered] = [1, 2, 4].map((flag) => Boolean(mask & flag));
		test('CLI=' + cli + ', login=' + loggedIn + ', registered=' + registered, async () => {
			const { agent } = makeAgent({ cli, loggedIn, registered });
			expect(await agent.status('claude-code')).toEqual({
				agent: 'claude-code',
				cli: { ok: cli, path: exe, version: cli ? '2.1.337 (Claude Code)' : null },
				login: cli && loggedIn ? 'ok' : 'no',
				linked: registered,
				ready: cli && loggedIn && registered
			});
		});
	}

	test('uses the exact probes, registers the agent, caches repeated reads and refreshes on demand', async () => {
		const { agent, runCalls, registrations } = makeAgent();
		await agent.status('claude-code');
		await agent.status('claude-code');
		expect(runCalls).toEqual([
			['where.exe', ['claude'], { encoding: 'utf8', timeout: 5000 }],
			[exe, ['--version'], { encoding: 'utf8', timeout: 10000, shell: false }],
			[exe, ['auth', 'status'], { encoding: 'utf8', timeout: 10000, shell: false }]
		]);
		expect(registrations).toEqual(['claude-code']);
		await agent.status('claude-code', true);
		expect(runCalls).toHaveLength(6);
		expect(registrations).toHaveLength(2);
	});

	test('antigravity uses its own exact probes, login exit code and registration', async () => {
		const { agent, runCalls, registrations } = makeAgent();
		expect(await agent.status('antigravity')).toMatchObject({ agent: 'antigravity', login: 'ok', linked: true, ready: true });
		expect(runCalls).toEqual([
			['where.exe', ['agy'], { encoding: 'utf8', timeout: 5000 }],
			[exe, ['--version'], { encoding: 'utf8', timeout: 10000, shell: false }],
			[exe, ['login', '--status'], { encoding: 'utf8', timeout: 10000, shell: false }]
		]);
		expect(registrations).toEqual(['antigravity']);
		expect(await makeAgent({ loggedIn: false }).agent.status('antigravity')).toMatchObject({ login: 'no', ready: false });
	});

	test('each agent has its own cache', async () => {
		const { agent, runCalls, registrations } = makeAgent();
		for (const id of ['claude-code', 'antigravity', 'claude-code', 'antigravity'] as const) {
			expect(await agent.status(id)).toMatchObject({ agent: id });
		}
		expect(runCalls).toHaveLength(6);
		expect(registrations).toEqual(['claude-code', 'antigravity']);
	});

	test('a slow CLI command does not block the server', async () => {
		let ticks = 0;
		const timer = setInterval(() => { ticks++; }, 20);
		try {
			const command = await runCommand(process.execPath, ['-e', 'setTimeout(() => process.exit(3), 600)'],
				{ encoding: 'utf8', timeout: 10_000 });
			expect(command.status).toBe(3);
			expect(ticks).toBeGreaterThan(5);
		} finally {
			clearInterval(timer);
		}
	});

	test('command results keep output and report a missing program', async () => {
		const options = { encoding: 'utf8', timeout: 10_000 } as const;
		expect(await runCommand(process.execPath, ['-e', 'console.log("ok")'], options)).toEqual({ status: 0, stdout: 'ok\n' });
		expect((await runCommand('silabs-no-such-program', [], options)).status).toBeNull();
	});

	test('links Antigravity through its own command, quoting only for a .cmd', async () => {
		const server = () => ({ command: 'D:\\a b\\node.exe', args: ['D:\\s\\mcp.mjs'], env: { SILABS_RUN_FILE: 'D:\\s x\\server.json', SILABS_CLIENT_SLOT: 'antigravity' } });
		for (const [file, shell, quote] of [['D:\\t\\agy.exe', false, ''], ['D:\\t\\agy.cmd', true, '"']] as const) {
			const { deps, register, runCalls } = makeAgent();
			const run = deps.run;
			deps.run = (name, args, options) => (name === 'where.exe' ? { status: 0, stdout: file } : run(name, args, options));
			expect(await createAgent({ deps, win: true, register, server }).linkGlobally()).toBe(true);
			expect(runCalls.at(-1)).toEqual([file, ['mcp', 'add',
				'--env', `${quote}SILABS_RUN_FILE=D:\\s x\\server.json${quote}`, '--env', 'SILABS_CLIENT_SLOT=antigravity',
				'silabs', '--', `${quote}D:\\a b\\node.exe${quote}`, 'D:\\s\\mcp.mjs'], { encoding: 'utf8', timeout: 20000, shell }]);
		}
	});

	test('a missing Claude is not ready', async () => {
		const { deps, register } = makeAgent();
		deps.run = () => ({ status: 1, stdout: '' });
		const agent = createAgent({ deps, win: true, register });
		expect(await agent.status('claude-code')).toEqual({
			agent: 'claude-code', cli: { ok: false, path: null, version: null }, login: 'no', linked: true, ready: false
		});
	});
});
