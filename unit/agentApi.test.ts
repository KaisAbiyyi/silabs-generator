import { describe, expect, test } from 'bun:test';
import path from 'node:path';
import { createAgentApi } from '../src/lib/server/agentApi';
import { createLaunchScripts } from '../src/lib/server/launchScripts';
import type { AgentDependencies, AgentStatus } from '../src/lib/server/agent';
import readyFixture from '../fixtures/agent/ready.json';

const id = 'b-20261209-080000-abcd';
const token = '00'.repeat(16);
const root = 'D:\\silabs-briefs';
const playground = 'D:\\silabs\\.silabs\\playground';
const origin = 'http://127.0.0.1:5176';

function mock(options: { active?: string; ready?: boolean; supported?: boolean; playground?: string; broken?: boolean; linkable?: boolean } = {}) {
	const status: AgentStatus = { ...readyFixture as AgentStatus, ready: options.ready ?? true };
	const spawn: Parameters<AgentDependencies['spawnConsole']>[] = [];
	const writes: string[] = [];
	const probes: (boolean | undefined)[] = [];
	const agents: string[] = [];
	const links: boolean[] = [];
	const registrations: string[] = [];
	const api = createAgentApi({
		token,
		supported: options.supported ?? true,
		agent: {
			status: async (agentId, fresh) => { probes.push(fresh); agents.push(agentId); return { ...status, agent: agentId }; },
			spawnConsole: (...args) => { spawn.push(args); },
			linkGlobally: async () => { links.push(true); return options.linkable ?? true; }
		},
		root: () => root,
		playground: () => options.playground ?? playground,
		register: (agentId) => {
			registrations.push(agentId);
			if (options.broken) throw new Error('unwritable');
		},
		activeId: () => options.active ?? id,
		scripts: (folder) => createLaunchScripts(folder, {
			mkdir: () => {},
			write: (file) => { writes.push(file); },
			rename: () => {},
			remove: () => {}
		})
	});
	return { api, status, spawn, writes, probes, agents, registrations, links };
}

function request(action: string, headers: Record<string, string> = { 'x-silabs-token': token, origin }, briefId = id, agent?: unknown) {
	return new Request(origin + '/api/agent/' + action, { method: 'POST', headers, body: JSON.stringify({ briefId, agent }) });
}

describe('T9 token, origin, active brief and readiness gates', () => {
	test('valid launch queues exactly one visible detached cmd', async () => {
		const { api, spawn, writes, registrations } = mock();
		const result = await api('launch', request('launch'));
		expect(result.status).toBe(202);
		expect(registrations).toEqual(['claude-code']);
		expect(await result.json()).toMatchObject({ launchedAt: expect.any(String) });
		expect(spawn).toEqual([['cmd.exe', ['/k', path.join(root, '.launch', 'run-claude-' + id + '.cmd')], {
			cwd: playground, detached: true, stdio: 'ignore', windowsHide: false
		}]]);
		expect(writes).toHaveLength(1);
	});

	for (const [label, headers] of [
		['missing token', { origin }],
		['wrong Origin', { origin: 'http://127.0.0.1:9999', 'x-silabs-token': token }]
	] as const) {
		test(label + ' rejects every action before a probe or write', async () => {
			const { api, spawn, writes, probes } = mock();
			for (const action of ['status', 'launch', 'login', 'link'] as const) {
				expect((await api(action, request(action, headers))).status).toBe(403);
			}
			expect([spawn, writes, probes]).toEqual([[], [], []]);
		});
	}

	test('inactive brief and invalid id never spawn', async () => {
		const { api, spawn, writes } = mock({ active: 'b-20261209-080000-aaaa' });
		expect((await api('launch', request('launch'))).status).toBe(409);
		expect((await api('launch', request('launch', undefined, '../escape'))).status).toBe(400);
		expect([spawn, writes]).toEqual([[], []]);
	});

	test('not ready returns status as JSON without a spawn', async () => {
		const { api, status, spawn, writes } = mock({ ready: false });
		const result = await api('launch', request('launch'));
		expect(result.status).toBe(412);
		expect(await result.json()).toEqual(status);
		expect([spawn, writes]).toEqual([[], []]);
	});

	test('unsupported OS and unsafe paths do not launch', async () => {
		const unsupported = mock({ supported: false });
		for (const action of ['launch', 'login'] as const) {
			expect((await unsupported.api(action, request(action))).status).toBe(501);
		}
		expect([unsupported.spawn, unsupported.writes]).toEqual([[], []]);
		// The owner can still start the agent by hand: it needs the registration.
		expect(unsupported.registrations).toEqual(['claude-code']);
		const unsafe = mock({ playground: 'D:\\try&again' });
		expect((await unsafe.api('launch', request('launch'))).status).toBe(422);
		expect([unsafe.spawn, unsafe.writes]).toEqual([[], []]);
	});

	test('a playground that cannot be written means not ready, without a spawn', async () => {
		const { api, status, spawn, writes } = mock({ broken: true });
		const result = await api('launch', request('launch'));
		expect(result.status).toBe(412);
		expect(await result.json()).toEqual({ ...status, linked: false, ready: false });
		expect([spawn, writes]).toEqual([[], []]);
	});

	test('localhost is allowed and fresh=1 refreshes status', async () => {
		const { api, status, probes } = mock();
		// A browser that opened localhost sends it as the Host too.
		const result = await api('status', request('status?fresh=1', { 'x-silabs-token': token, host: 'localhost:5176', origin: 'http://localhost:5176' }));
		expect(await result.json()).toEqual(status);
		expect(probes).toEqual([true]);
	});

	test('another port that SILABS runs on is accepted; a foreign Host name is not', async () => {
		const { api, probes } = mock();
		const other = await api('status', request('status', { 'x-silabs-token': token, host: '127.0.0.1:6000', origin: 'http://127.0.0.1:6000' }));
		expect(other.status).toBe(200);
		const rebound = await api('status', request('status', { 'x-silabs-token': token, host: 'evil.example:5176', origin: 'http://evil.example:5176' }));
		expect(rebound.status).toBe(403);
		expect(probes).toHaveLength(1);
	});
});

describe('agent choice', () => {
	const headers = { 'x-silabs-token': token, origin };

	test('a missing agent means claude-code; antigravity gets its own probe and scripts', async () => {
		const { api, spawn, agents } = mock();
		expect((await api('launch', request('launch'))).status).toBe(202);
		expect((await api('launch', request('launch', headers, id, 'antigravity'))).status).toBe(202);
		expect((await api('login', request('login', headers, id, 'antigravity'))).status).toBe(202);
		expect((await api('login', request('login'))).status).toBe(202);
		expect(await (await api('status', request('status', headers, id, 'antigravity'))).json())
			.toMatchObject({ agent: 'antigravity' });
		expect(agents).toEqual(['claude-code', 'antigravity', 'antigravity', 'claude-code', 'antigravity']);
		expect(spawn.map(([, args]) => path.basename(args[1]))).toEqual([
			'run-claude-' + id + '.cmd', 'run-antigravity-' + id + '.cmd', 'login-antigravity.cmd', 'login.cmd'
		]);
	});

	test('the computer-wide connection is Antigravity only, and a refusal is reported', async () => {
		const headers = { 'x-silabs-token': token, origin };
		const { api, links } = mock({ supported: false });
		expect((await api('link', request('link', headers, id, 'claude-code'))).status).toBe(400);
		expect(links).toEqual([]);
		expect((await api('link', request('link', headers, id, 'antigravity'))).status).toBe(200);
		expect(links).toEqual([true]);
		expect((await mock({ linkable: false }).api('link', request('link', headers, id, 'antigravity'))).status).toBe(502);
	});

	for (const bad of ['codex', 'constructor', '', null, 7]) {
		test('unknown agent ' + JSON.stringify(bad) + ' returns 400 before any probe or spawn', async () => {
			const { api, spawn, writes, probes } = mock();
			for (const action of ['status', 'login', 'launch'] as const) {
				const result = await api(action, request(action, headers, id, bad));
				expect(result.status).toBe(400);
				expect(await result.json()).toEqual({ error: 'Agent tidak dikenal.' });
			}
			expect([spawn, writes, probes]).toEqual([[], [], []]);
		});
	}
});
