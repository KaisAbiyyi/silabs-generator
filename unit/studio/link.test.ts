// The Studio tab's side of the relay. Ported from sibambo-editor unit/agent/agent-link.test.ts;
// the transport is now an SSE response and a POST instead of a WebSocket.
import { describe, expect, test } from 'bun:test';
import type { AgentCall, AgentReply } from '../../src/lib/engine/agent/agent-host';
import { parseEvent, RECONNECT_DELAYS_MS, StudioLink } from '../../src/lib/studio/link';
import type { Connection } from '../../src/lib/studio/types';

const flush = async (rounds = 5) => { for (let i = 0; i < rounds; i += 1) await new Promise((resolve) => setTimeout(resolve, 0)); };
const call = (id: string, tool = 'describe_scene') => ({ type: 'agent_call', id, slot: 'claude', session: 'a'.repeat(32), tool, args: {} });

function setup(handle: (value: AgentCall) => Promise<AgentReply> = async (value) => ({ ok: true, result: { echo: value.tool } })) {
	const streams: { push: (event: unknown) => void; raw: (text: string) => void; end: () => void }[] = [];
	const posts: string[] = [];
	const tokens: string[] = [];
	const states: Connection[] = [];
	const handled: AgentCall[] = [];
	const timers: { callback: () => void; ms: number }[] = [];
	let status = 200;
	let token = 'first';
	const fakeFetch = (async (url: string, init: RequestInit) => {
		tokens.push((init.headers as Record<string, string>)['x-silabs-token']);
		if (url === '/api/studio/result') { posts.push(init.body as string); return new Response(null, { status: 204 }); }
		if (status !== 200) return new Response(null, { status });
		let controller!: ReadableStreamDefaultController<Uint8Array>;
		const body = new ReadableStream<Uint8Array>({ start: (value) => { controller = value; } });
		const raw = (text: string) => controller.enqueue(new TextEncoder().encode(text));
		streams.push({ raw, push: (event) => raw(`data: ${JSON.stringify(event)}\n\n`), end: () => controller.close() });
		streams.at(-1)!.push({ type: 'hello', connection: `c${streams.length}` });
		return new Response(body);
	}) as unknown as typeof fetch;
	const link = new StudioLink({
		handle: async (value) => { handled.push(value); return handle(value); },
		changed: (value) => states.push(value),
		token: () => token,
		refreshToken: async () => { token = 'second'; status = 200; },
		fetch: fakeFetch,
		setTimer: (callback, ms) => { timers.push({ callback, ms }); return timers.length; },
		clearTimer: () => {}
	});
	const frames = () => posts.map((body) => JSON.parse(body) as { connection: string; frame: any });
	return { link, streams, posts, frames, tokens, states, handled, timers, refuse: (value: number) => { status = value; } };
}

describe('StudioLink', () => {
	test('a call is run once and answered for its own connection with exact keys', async () => {
		const { link, streams, frames, handled, states, tokens } = setup();
		link.connect();
		await flush();
		expect(states.at(-1)).toBe('connected');
		streams[0]!.push(call('r1'));
		await flush();
		expect(handled).toEqual([{ id: 'r1', slot: 'claude', session: 'a'.repeat(32), tool: 'describe_scene', args: {} }]);
		expect(frames()).toEqual([{ connection: 'c1', frame: { type: 'agent_result', id: 'r1', ok: true, result: { echo: 'describe_scene' } } }]);
		expect(new Set(tokens)).toEqual(new Set(['first']));
		link.dispose();
	});

	test('pings, malformed and extra-key frames are ignored', async () => {
		const { link, streams, handled } = setup();
		link.connect();
		await flush();
		streams[0]!.raw(': ping\n\n');
		streams[0]!.raw('data: not json\n\n');
		streams[0]!.push({ ...call('r1'), extra: 1 });
		streams[0]!.push({ type: 'agent_call', id: 'r2' });
		await flush();
		expect(handled).toHaveLength(0);
		expect(parseEvent('[1]')).toBeNull();
		link.dispose();
	});

	test('reconnects with backoff; superseded stops until the owner takes over', async () => {
		const { link, streams, timers, states } = setup();
		link.connect();
		await flush();
		streams[0]!.end();
		await flush();
		expect(states.at(-1)).toBe('offline');
		expect(timers.map((timer) => timer.ms)).toEqual([RECONNECT_DELAYS_MS[0]]);
		timers[0]!.callback();
		await flush();
		streams[1]!.push({ type: 'superseded' });
		await flush();
		expect(states.at(-1)).toBe('superseded');
		expect(timers).toHaveLength(1);
		link.connect();
		await flush();
		expect(states.at(-1)).toBe('connected');
		link.dispose();
	});

	test('a restarted server refuses the old token once; the page fetches a new one', async () => {
		const { link, timers, states, tokens, refuse } = setup();
		refuse(403);
		link.connect();
		await flush();
		expect(states.at(-1)).toBe('offline');
		timers[0]!.callback();
		await flush();
		expect(states.at(-1)).toBe('connected');
		expect(tokens).toEqual(['first', 'second']);
		link.dispose();
	});

	test('an in-flight call that outlives its connection is dropped and does not stall the new one', async () => {
		let release!: () => void;
		const gate = new Promise<void>((resolve) => { release = resolve; });
		const { link, streams, timers, frames } = setup(async (value) => {
			if (value.id === 'old') await gate;
			return { ok: true, result: { id: value.id } };
		});
		link.connect();
		await flush();
		streams[0]!.push(call('old'));
		await flush();
		streams[0]!.end();
		await flush();
		timers[0]!.callback();
		await flush();
		streams[1]!.push(call('new-1'));
		await flush();
		release();
		await flush(10);
		streams[1]!.push(call('new-2'));
		await flush(10);
		expect(frames().map((body) => [body.connection, body.frame.id])).toEqual([['c2', 'new-1'], ['c2', 'new-2']]);
		link.dispose();
	});

	test('an oversized result of a committed write stays a committed success, never BUDGET_EXCEEDED', async () => {
		const huge = 'x'.repeat(4 * 1024 * 1024 + 16);
		const replies: AgentReply[] = [
			{ ok: true, result: { receipt: huge }, committed: { revision: 9, entityIds: ['a', 'b'] } },
			{ ok: false, error: { code: 'EDITOR_RENDER_FAILED', message: 'm', retryable: false, nextAction: 'n', detail: { committed: true, revision: 10, entityIds: [huge] } }, committed: { revision: 10, entityIds: [huge] } },
			{ ok: true, result: { page: huge } }
		];
		let index = 0;
		const { link, streams, posts, frames } = setup(async () => replies[index++]!);
		link.connect();
		await flush();
		for (const id of ['c1', 'c2', 'c3']) {
			streams[0]!.push(call(id, 'model_ops'));
			await flush(10);
		}
		expect(posts).toHaveLength(3);
		for (const body of frames()) expect(new TextEncoder().encode(JSON.stringify(body.frame)).length).toBeLessThanOrEqual(4 * 1024 * 1024);
		const [committedOk, renderFailed, read] = frames().map((body) => body.frame);
		expect(committedOk).toMatchObject({ id: 'c1', ok: true, result: { committed: true, truncated: true, revision: 9, entityIds: ['a', 'b'], entityCount: 2 } });
		expect(renderFailed).toMatchObject({ id: 'c2', ok: false, error: { code: 'EDITOR_RENDER_FAILED', retryable: false, detail: { committed: true, truncated: true, revision: 10, entityCount: 1 } } });
		expect(read).toMatchObject({ id: 'c3', ok: false, error: { code: 'BUDGET_EXCEEDED' } });
		link.dispose();
	});
});
