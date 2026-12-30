// The relay between the agent's tool calls and the one Studio tab, ported from
// sibambo-bomc-builder service/agent_relay.py: one primary tab, bounded FIFO, one call in flight.
// It holds no geometry. The transport of a tab (SSE out, POST back) lives in the routes.
import { randomBytes } from 'node:crypto';
import { failure, MAX_REQUEST, type ErrorBody, type Reply } from './errors.mjs';
import type { Recorder } from './recorder';

export const READ_TIMEOUT = 30_000;
export const WRITE_TIMEOUT = 120_000;
export const QUEUE_LIMIT = 8;
export const READ_TOOLS = ['describe_scene', 'describe_element', 'query_region', 'measure', 'check_model', 'render_view'] as const;
export const RELAY_TOOLS: readonly string[] = [...READ_TOOLS, 'get_floor_plan', 'edit_model', 'model_ops', 'undo'];

const SLOT = /^[a-z][a-z0-9-]{0,31}$/;
const SESSION = /^[0-9a-f]{32}$/;

export type Tab = { id: string; send: (event: object) => void; close: () => void };
type Job = { tab: Tab; slot: string; session: string; tool: string; args: unknown; done: (reply: Reply) => void };

const offline = () => failure('EDITOR_OFFLINE', 'Open the Studio page in SILABS for this brief and keep the tab open');
const late = () => failure('EDITOR_TIMEOUT', 'The Studio may still finish; call describe_scene before retrying');
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);

export class AgentHub {
	private primary: Tab | null = null;
	private readonly queue: Job[] = [];
	private working = false;
	private readonly pending = new Map<string, (reply: Reply) => void>();
	ignored = 0;

	constructor(private readonly options: { recorder?: Pick<Recorder, 'append'>; readTimeout?: number; writeTimeout?: number } = {}) {}

	get connected(): boolean { return this.primary !== null; }

	/** The newest tab wins; the previous one is told why and closed. */
	attach(tab: Tab): void {
		const previous = this.primary;
		if (previous) this.detach(previous);
		this.primary = tab;
		if (previous) {
			try { previous.send({ type: 'superseded' }); previous.close(); } catch { /* already gone */ }
		}
	}

	detach(tab: Tab): void {
		if (this.primary !== tab) return;
		this.primary = null;
		for (const settle of [...this.pending.values()]) settle(offline());
	}

	/** Something the server answered itself, shown in the tab's activity list. */
	notify(event: object): void {
		const tab = this.primary;
		if (!tab) return;
		try { tab.send(event); } catch { this.detach(tab); }
	}

	/** A result from a tab. Only the primary tab may answer, and only with the exact shape. */
	receive(connection: string, message: unknown): boolean {
		const tab = this.primary;
		if (tab && tab.id === connection && isObject(message) && message.type === 'agent_result'
			&& typeof message.id === 'string' && typeof message.ok === 'boolean') {
			const key = message.ok ? 'result' : 'error';
			const body = message[key];
			const shape = Object.keys(message).sort().join(',') === ['id', 'ok', key, 'type'].sort().join(',')
				&& (message.ok || (isObject(body) && ['code', 'message', 'retryable', 'nextAction'].every((name) => name in body)));
			const settle = this.pending.get(message.id);
			if (shape && settle) {
				settle(message.ok ? { ok: true, result: body } : { ok: false, error: body as ErrorBody });
				return true;
			}
		}
		this.ignored += 1;
		return false;
	}

	/** One tool call. Every call, refused ones included, goes to the session recording. */
	async call(slot: unknown, session: unknown, tool: unknown, args: unknown): Promise<Reply> {
		const started = performance.now();
		const reply = await this.admit(slot, session, tool, args);
		this.options.recorder?.append(slot as string, session as string, String(tool), args, reply, performance.now() - started);
		return reply;
	}

	private admit(slot: unknown, session: unknown, tool: unknown, args: unknown): Reply | Promise<Reply> {
		if (typeof slot !== 'string' || !SLOT.test(slot) || typeof session !== 'string' || !SESSION.test(session)
			|| typeof tool !== 'string' || !RELAY_TOOLS.includes(tool) || !isObject(args)) {
			return failure('INVALID_REQUEST', 'Invalid add-on call identity, tool or arguments');
		}
		if (Buffer.byteLength(JSON.stringify(args)) > MAX_REQUEST) return failure('BUDGET_EXCEEDED', 'Add-on request exceeds 256 KiB');
		const tab = this.primary;
		if (!tab) return offline();
		if (this.queue.length >= QUEUE_LIMIT) return failure('BUSY', 'Studio call queue is full');
		return new Promise<Reply>((done) => {
			this.queue.push({ tab, slot, session, tool, args, done });
			void this.work();
		});
	}

	private async work(): Promise<void> {
		if (this.working) return;
		this.working = true;
		try {
			for (let job = this.queue.shift(); job; job = this.queue.shift()) job.done(await this.roundTrip(job));
		} finally {
			this.working = false;
		}
	}

	private roundTrip(job: Job): Promise<Reply> {
		if (job.tab !== this.primary) return Promise.resolve(offline());
		const id = randomBytes(16).toString('hex');
		const limit = (READ_TOOLS as readonly string[]).includes(job.tool)
			? this.options.readTimeout ?? READ_TIMEOUT
			: this.options.writeTimeout ?? WRITE_TIMEOUT;
		return new Promise<Reply>((resolve) => {
			const settle = (reply: Reply) => {
				if (!this.pending.delete(id)) return;
				clearTimeout(timer);
				resolve(reply);
			};
			const timer = setTimeout(() => settle(late()), limit);
			this.pending.set(id, settle);
			try {
				job.tab.send({ type: 'agent_call', id, slot: job.slot, session: job.session, tool: job.tool, args: job.args });
			} catch {
				this.detach(job.tab);
				settle(offline());
			}
		});
	}
}
