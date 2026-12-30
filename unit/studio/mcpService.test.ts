// What one agent tool call returns, and what the owner can see of it afterwards. Covers the intent of
// tests/test_addon_protocol.py and tests/test_local_calls.py; the real stdio client is in tests/agent.spec.ts.
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AgentHub } from '../../src/lib/server/studio/hub';
import { logLocalCall } from '../../src/lib/server/studio/localCalls';
import { answerMcpCall, type McpCall } from '../../src/lib/server/studio/mcpService';

const guide = path.resolve(import.meta.dir, '../../src/lib/server/studio/guide');
const SESSION = 'a'.repeat(32);
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

let root: string;
beforeEach(() => { root = fs.mkdtempSync(path.join(os.tmpdir(), 'silabs-mcp-')); });
afterEach(() => { fs.rmSync(root, { recursive: true, force: true }); });

function setup() {
	const messages: any[] = [];
	const hub = new AgentHub();
	const ask = (tool: string, args: object = {}) => answerMcpCall(hub, { guide, briefs: () => path.join(root, 'briefs'), sessions: path.join(root, 'sessions') },
		{ session: SESSION, slot: 'claude', tool, args, pid: 42 } as McpCall);
	const attach = () => hub.attach({ id: 't', send: (event) => { messages.push(event); }, close: () => {} });
	const reply = async (result: unknown) => {
		await tick();
		hub.receive('t', { type: 'agent_result', id: messages.filter((m) => m.type === 'agent_call').at(-1).id, ok: true, result });
	};
	const structured = async (answer: ReturnType<typeof ask>) => (await answer).structuredContent as any;
	return { hub, messages, ask, attach, reply, structured };
}

describe('one MCP call', () => {
	test('read_guide works without a tab, lists topics for an unknown one and never leaves the folder', async () => {
		const { ask, structured } = setup();
		const index = await ask('read_guide', { topic: null });
		expect(index.isError).toBe(false);
		expect((index.content[0] as { text: string }).text.startsWith('# SILABS Studio')).toBe(true);
		for (const topic of ['../../auth', 'nope']) {
			const missing = await structured(ask('read_guide', { topic }));
			expect(missing.error.code).toBe('NOT_FOUND');
			expect(missing.error.message).toContain('design-process');
		}
	});

	test('without a tab the model tools say EDITOR_OFFLINE', async () => {
		const { ask, structured } = setup();
		expect((await structured(ask('describe_scene'))).error.code).toBe('EDITOR_OFFLINE');
	});

	test('a string result is kept, and a result over 1 MiB passes', async () => {
		const { ask, attach, reply } = setup();
		attach();
		let pending = ask('get_floor_plan', { moduleId: 'house/ground' });
		await reply('Floor plan pending');
		expect((await pending).content[0]).toMatchObject({ type: 'text' });
		expect(JSON.stringify((await pending).content)).toContain('Floor plan pending');
		const large = 'x'.repeat(1024 * 1024 + 512);
		pending = ask('get_floor_plan', { moduleId: 'house/ground', format: 'svg' });
		await reply(large);
		expect(((await pending).structuredContent as { result: string }).result).toBe(large);
	});

	test('render_view returns the picture once, as an image; a reply without one is an error', async () => {
		const { ask, attach, reply } = setup();
		attach();
		let pending = ask('render_view', { view: 'eye' });
		await reply({ revision: 13, mimeType: 'image/jpeg', bytes: 3, image: 'QUJD' });
		const picture = await pending;
		expect(picture.isError).toBe(false);
		expect(picture.content[0]).toEqual({ type: 'image', data: 'QUJD', mimeType: 'image/jpeg' });
		expect(picture.structuredContent).toEqual({ ok: true, revision: 13, mimeType: 'image/jpeg', bytes: 3 });
		expect((picture.content[1] as { text: string }).text).not.toContain('QUJD');
		pending = ask('render_view');
		await reply({ revision: 13 });
		expect((await pending).isError).toBe(true);
	});

	test('a result over 4 MiB is refused', async () => {
		const { ask, attach, reply, structured } = setup();
		attach();
		const pending = structured(ask('query_region'));
		await reply({ page: 'x'.repeat(4 * 1024 * 1024) });
		expect((await pending).error.code).toBe('BUDGET_EXCEEDED');
	});

	test('guide and brief reads are logged without content and shown in the tab', async () => {
		const { ask, attach, messages } = setup();
		attach();
		await ask('read_brief', { part: 'index' });
		await ask('read_guide', { topic: 'design-process' });
		const [file] = fs.readdirSync(path.join(root, 'sessions', 'local-calls'));
		const rows = fs.readFileSync(path.join(root, 'sessions', 'local-calls', file), 'utf8').trim().split('\n').map((line) => JSON.parse(line));
		expect(rows.map((row) => [row.tool, row.args, row.ok, row.slot, row.pid])).toEqual([
			['read_brief', { part: 'index' }, false, 'claude', 42], ['read_guide', { topic: 'design-process' }, true, 'claude', 42]
		]);
		expect(rows[1].bytes).toBeGreaterThan(100);
		expect(JSON.stringify(rows)).not.toContain('design process');
		expect(messages.map((message) => [message.type, message.tool])).toEqual([['activity', 'read_brief'], ['activity', 'read_guide']]);
	});

	test('the local log is dated in Jakarta, and a write failure is swallowed', () => {
		const now = new Date('2026-12-20T18:30:01.234Z');
		logLocalCall(root, { slot: 'claude', pid: 1, tool: 'read_brief', args: { part: 'narrative' }, ok: true, bytes: 5 }, now);
		expect(fs.readdirSync(path.join(root, 'local-calls'))).toEqual(['2026-12-21.jsonl']);
		expect(fs.readFileSync(path.join(root, 'local-calls', '2026-12-21.jsonl'), 'utf8'))
			.toBe('{"t":"2026-12-21T01:30:01.234+07:00","slot":"claude","pid":1,"tool":"read_brief","args":{"part":"narrative"},"ok":true,"bytes":5}\n');
		const blocked = path.join(root, 'file');
		fs.writeFileSync(blocked, 'x');
		expect(() => logLocalCall(blocked, { slot: 'claude', pid: 1, tool: 'read_guide', args: {}, ok: true, bytes: 1 })).not.toThrow();
	});
});
