// The Studio tab's side of the relay: tool calls arrive as server-sent events, results go back by
// POST. Call queueing, reconnect back-off and result compaction follow the Editor's agent-link.ts.
import type { AgentCall, AgentReply } from '../engine/agent/agent-host';
import type { Connection } from './types';

export const AGENT_CALL_FRAME_LIMIT = 1024 * 1024;
export const AGENT_RESULT_FRAME_LIMIT = 4 * 1024 * 1024;
export const RECONNECT_DELAYS_MS = [1000, 2000, 4000, 8000, 16000, 30000] as const;
const COMPACT_ID_LIMIT = 100;
const COMPACT_ID_LENGTH = 256;

/** Something the server answered without the tab (read_brief, read_guide). */
export type ServerActivity = { at: number; tool: string; ok: boolean };

export type StudioLinkOptions = {
	handle: (call: AgentCall) => Promise<AgentReply>;
	changed: (connection: Connection) => void;
	activity?: (item: ServerActivity) => void;
	/** The server-start token of the page. */
	token: () => string;
	/** Fetches a new token after the server was restarted. */
	refreshToken?: () => Promise<void>;
	fetch?: typeof fetch;
	setTimer?: (callback: () => void, ms: number) => unknown;
	clearTimer?: (handle: unknown) => void;
};

const bytes = (text: string) => new TextEncoder().encode(text).length;

/** One `data:` event from the server as a call, a notice, or null (pings and malformed frames). */
export function parseEvent(raw: string):
	| { type: 'hello'; connection: string }
	| { type: 'superseded' }
	| { type: 'activity'; item: ServerActivity }
	| { type: 'call'; call: AgentCall }
	| null {
	if (bytes(raw) > AGENT_CALL_FRAME_LIMIT) return null;
	let message: unknown;
	try { message = JSON.parse(raw); } catch { return null; }
	if (typeof message !== 'object' || message === null || Array.isArray(message)) return null;
	const frame = message as Record<string, unknown>;
	if (frame.type === 'superseded') return { type: 'superseded' };
	if (frame.type === 'hello') return typeof frame.connection === 'string' ? { type: 'hello', connection: frame.connection } : null;
	if (frame.type === 'activity') {
		return typeof frame.tool === 'string' && typeof frame.at === 'number'
			? { type: 'activity', item: { at: frame.at, tool: frame.tool, ok: frame.ok === true } } : null;
	}
	if (frame.type !== 'agent_call' || Object.keys(frame).sort().join(',') !== 'args,id,session,slot,tool,type') return null;
	if (typeof frame.id !== 'string' || frame.id.length < 1 || frame.id.length > 128) return null;
	if (typeof frame.slot !== 'string' || typeof frame.tool !== 'string' || frame.tool.length > 64) return null;
	if (frame.session !== null && (typeof frame.session !== 'string' || frame.session.length > 128)) return null;
	return { type: 'call', call: { id: frame.id, slot: frame.slot, session: frame.session as string | null, tool: frame.tool, args: frame.args } };
}

/**
 * The `agent_result` frame for a reply, kept within 4 MiB. A committed write must stay committed in
 * that frame, so it never becomes BUDGET_EXCEEDED; only a reply that changed nothing may.
 */
export function resultFrame(id: string, reply: AgentReply): string {
	const frame = JSON.stringify(reply.ok ? { type: 'agent_result', id, ok: true, result: reply.result } : { type: 'agent_result', id, ok: false, error: reply.error });
	if (bytes(frame) <= AGENT_RESULT_FRAME_LIMIT) return frame;
	const committed = reply.committed;
	if (!committed) {
		return JSON.stringify({ type: 'agent_result', id, ok: false, error: {
			code: 'BUDGET_EXCEEDED', message: 'The tool result exceeds 4 MiB; nothing was changed.', retryable: false, nextAction: 'Ask for a smaller page or limit.'
		} });
	}
	const compact = (entityIds: string[]) => ({ committed: true, truncated: true, revision: committed.revision, entityIds, entityCount: committed.entityIds.length });
	const build = (entityIds: string[]) => reply.ok
		? JSON.stringify({ type: 'agent_result', id, ok: true, result: {
			...compact(entityIds), message: 'The change was committed; its full result exceeded 4 MiB. Call describe_scene for details.'
		} })
		: JSON.stringify({ type: 'agent_result', id, ok: false, error: {
			code: reply.error.code, message: reply.error.message.slice(0, 1024), retryable: false, nextAction: reply.error.nextAction.slice(0, 1024),
			detail: compact(entityIds)
		} });
	const shortIds = committed.entityIds.filter((entityId) => entityId.length <= COMPACT_ID_LENGTH).slice(0, COMPACT_ID_LIMIT);
	const withIds = build(shortIds);
	return bytes(withIds) <= AGENT_RESULT_FRAME_LIMIT ? withIds : build([]);
}

export class StudioLink {
	private generation = 0;
	private attempts = 0;
	private retry: unknown = null;
	private abort: AbortController | null = null;
	private connection = '';
	private queue: { call: AgentCall; generation: number }[] = [];
	private pumping = false;
	private stopped = false;

	constructor(private readonly options: StudioLinkOptions) {}

	private request(url: string, init: RequestInit) {
		return (this.options.fetch ?? fetch)(url, { ...init, headers: { 'x-silabs-token': this.options.token(), 'content-type': 'application/json' } });
	}

	/** Connects, or takes the agent back after another tab superseded this one. */
	connect(): void {
		this.stopped = false;
		this.attempts = 0;
		void this.open();
	}

	dispose(): void {
		this.stop();
	}

	private stop() {
		this.stopped = true;
		this.generation += 1;
		this.clearRetry();
		this.queue = [];
		this.abort?.abort();
		this.abort = null;
	}

	private clearRetry() {
		if (this.retry !== null) (this.options.clearTimer ?? ((handle) => clearTimeout(handle as number)))(this.retry);
		this.retry = null;
	}

	private async open() {
		if (this.stopped) return;
		this.clearRetry();
		this.abort?.abort();
		const abort = (this.abort = new AbortController());
		const generation = ++this.generation;
		const current = () => !this.stopped && generation === this.generation;
		this.options.changed('connecting');
		try {
			const response = await this.request('/api/studio/stream', { method: 'POST', signal: abort.signal });
			if (response.status === 403) await this.options.refreshToken?.();
			if (!response.ok || !response.body) throw new Error(`stream ${response.status}`);
			const reader = response.body.getReader();
			const decoder = new TextDecoder();
			let buffered = '';
			while (current()) {
				const { done, value } = await reader.read();
				if (done) break;
				buffered += decoder.decode(value, { stream: true });
				for (let end = buffered.indexOf('\n\n'); end >= 0; end = buffered.indexOf('\n\n')) {
					const block = buffered.slice(0, end);
					buffered = buffered.slice(end + 2);
					if (current() && block.startsWith('data: ')) this.receive(block.slice(6), generation);
				}
				if (buffered.length > AGENT_CALL_FRAME_LIMIT) throw new Error('frame too large');
			}
		} catch {
			// A dropped or refused stream is retried below.
		}
		if (current()) this.scheduleReconnect();
	}

	private receive(raw: string, generation: number) {
		const event = parseEvent(raw);
		if (!event) return;
		if (event.type === 'hello') {
			this.connection = event.connection;
			this.attempts = 0;
			this.options.changed('connected');
		} else if (event.type === 'superseded') {
			this.stop();
			this.options.changed('superseded');
		} else if (event.type === 'activity') {
			this.options.activity?.(event.item);
		} else {
			this.queue.push({ call: event.call, generation });
			void this.pump();
		}
	}

	/** One call at a time, in arrival order. A reply for a connection that is gone is dropped. */
	private async pump() {
		if (this.pumping) return;
		this.pumping = true;
		try {
			while (this.queue.length && !this.stopped) {
				const { call, generation } = this.queue.shift()!;
				if (generation !== this.generation) continue;
				const connection = this.connection;
				let reply: AgentReply;
				try { reply = await this.options.handle(call); }
				catch (error) {
					reply = { ok: false, error: { code: 'INVALID_COMMAND', message: error instanceof Error ? error.message : 'Agent host failure.', retryable: false, nextAction: 'Tell the owner.' } };
				}
				if (generation !== this.generation) continue; // the server already reported EDITOR_OFFLINE
				try {
					await this.request('/api/studio/result', { method: 'POST', body: `{"connection":${JSON.stringify(connection)},"frame":${resultFrame(call.id, reply)}}` });
				} catch { /* the server times the call out */ }
			}
		} finally {
			this.pumping = false;
			if (this.queue.length && !this.stopped) void this.pump();
		}
	}

	private scheduleReconnect() {
		// Calls of the dropped stream cannot be answered; the server already reports EDITOR_OFFLINE.
		this.queue = [];
		const delay = RECONNECT_DELAYS_MS[Math.min(this.attempts, RECONNECT_DELAYS_MS.length - 1)]!;
		this.attempts += 1;
		this.options.changed('offline');
		this.retry = (this.options.setTimer ?? ((callback, ms) => setTimeout(callback, ms)))(() => {
			this.retry = null;
			void this.open();
		}, delay);
	}
}
