// Relay rules, ported from sibambo-bomc-builder tests/test_agent_relay.py.
import { describe, expect, test } from 'bun:test';
import { AgentHub, type Tab } from '../../src/lib/server/studio/hub';
import type { Reply } from '../../src/lib/server/studio/errors.mjs';

const SESSION = 'a'.repeat(32);
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

function tab(id: string) {
	const messages: any[] = [];
	const value = { id, closed: false, send: (event: object) => { messages.push(event); }, close: () => { value.closed = true; } };
	return { tab: value as Tab & { closed: boolean }, messages, calls: () => messages.filter((message) => message.type === 'agent_call') };
}

function setup(options: { readTimeout?: number } = {}) {
	const rows: unknown[][] = [];
	const hub = new AgentHub({ ...options, recorder: { append: (...row) => { rows.push(row); } } });
	const first = tab('t1');
	hub.attach(first.tab);
	const measure = (args: unknown = {}) => hub.call('claude', SESSION, 'measure', args);
	const answer = (from: ReturnType<typeof tab>, call: any, result: unknown = { revision: 4 }) =>
		hub.receive(from.tab.id, { type: 'agent_result', id: call.id, ok: true, result });
	return { hub, first, rows, measure, answer };
}

const code = (reply: Reply) => (reply.ok ? 'ok' : reply.error.code);

describe('AgentHub', () => {
	test('the latest tab is primary: it fences old results and ends calls in flight', async () => {
		const { hub, first, measure, answer } = setup();
		const pending = measure();
		await tick();
		const call = first.calls()[0];
		const second = tab('t2');
		hub.attach(second.tab);
		expect(first.tab.closed).toBe(true);
		expect(first.messages.at(-1)).toEqual({ type: 'superseded' });
		expect(answer(first, call)).toBe(false);
		expect(code(await pending)).toBe('EDITOR_OFFLINE');
		hub.detach(first.tab);
		const next = measure();
		await tick();
		answer(second, second.calls()[0]);
		expect(code(await next)).toBe('ok');
	});

	test('one call in flight, eight waiting in order, the next one is BUSY, all are recorded', async () => {
		const { first, measure, answer, rows } = setup();
		const pending = [measure({ n: 0 })];
		for (let n = 1; n <= 8; n++) pending.push(measure({ n }));
		await tick();
		const busy = await measure({ n: 9 });
		expect(code(busy)).toBe('BUSY');
		expect(!busy.ok && busy.error.retryAfterMs).toBe(250);
		expect(first.calls()).toHaveLength(1);
		for (let n = 0; n <= 8; n++) {
			expect(first.calls()[n].args.n).toBe(n);
			answer(first, first.calls()[n], {});
			await tick();
		}
		expect((await Promise.all(pending)).every((reply) => reply.ok)).toBe(true);
		expect(rows).toHaveLength(10);
	});

	test('a timeout ends the call; its late reply does not complete the next one', async () => {
		const { first, measure, answer } = setup({ readTimeout: 10 });
		expect(code(await measure())).toBe('EDITOR_TIMEOUT');
		const old = first.calls()[0];
		let done = false;
		const next = measure().then((reply) => { done = true; return reply; });
		await tick();
		expect(answer(first, old)).toBe(false);
		await tick();
		expect(done).toBe(false);
		answer(first, first.calls()[1]);
		expect(code(await next)).toBe('ok');
	});

	test('a tab that goes away mid-call, and calls without a tab, fail without hanging', async () => {
		const { hub, first, measure } = setup();
		const pending = measure();
		await tick();
		hub.detach(first.tab);
		expect(code(await pending)).toBe('EDITOR_OFFLINE');
		expect(code(await measure())).toBe('EDITOR_OFFLINE');
	});

	test('a tab whose stream cannot be written to is dropped', async () => {
		const { hub, measure } = setup();
		hub.attach({ id: 'broken', send: () => { throw new Error('closed'); }, close: () => {} });
		expect(code(await measure())).toBe('EDITOR_OFFLINE');
		expect(hub.connected).toBe(false);
	});

	test('invalid results are ignored; the request budget and identities are checked before sending', async () => {
		const { hub, first, measure } = setup();
		const pending = measure();
		await tick();
		const { id } = first.calls()[0];
		for (const bad of [[], { type: 'agent_result', id, ok: 'yes', result: {} }, { type: 'agent_result', id, ok: true, error: {} },
			{ type: 'agent_result', id, ok: false, error: { code: 'X' } }, { type: 'agent_result', id, ok: true, result: {}, extra: 1 }]) {
			expect(hub.receive('t1', bad)).toBe(false);
		}
		expect(hub.receive('someone-else', { type: 'agent_result', id, ok: true, result: {} })).toBe(false);
		hub.receive('t1', { type: 'agent_result', id, ok: false, error: { code: 'NO_EDITABLE_DOCUMENT', message: 'Open a model', retryable: false, nextAction: 'Open a model' } });
		expect(code(await pending)).toBe('NO_EDITABLE_DOCUMENT');
		expect(code(await measure({ x: 'x'.repeat(256 * 1024) }))).toBe('BUDGET_EXCEEDED');
		for (const [slot, session, tool, args] of [['../x', SESSION, 'measure', {}], ['claude', 'short', 'measure', {}], ['claude', SESSION, 'read_brief', {}], ['claude', SESSION, 'measure', []]]) {
			expect(code(await hub.call(slot, session, tool, args))).toBe('INVALID_REQUEST');
		}
		expect(first.calls()).toHaveLength(1);
	});

	test('a picture reaches the agent but the recording only gets its hash', async () => {
		const { hub, first, answer, rows } = setup();
		const image = 'QUJD'.repeat(1000);
		const pending = hub.call('claude', SESSION, 'render_view', { view: 'top' });
		await tick();
		answer(first, first.calls()[0], { revision: 9, mimeType: 'image/jpeg', bytes: 3000, image });
		const reply = await pending;
		expect(reply.ok && (reply.result as { image: string }).image).toBe(image);
		// The recorder receives the reply and hashes the picture itself (see recorder.test.ts).
		expect(rows).toHaveLength(1);
	});
});
