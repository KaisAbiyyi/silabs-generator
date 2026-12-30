// Best-effort session recording (JSONL), ported from service/recorder.py. It never stores secrets,
// and a picture is stored only as its hash.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Reply } from './errors.mjs';

export const MAX_SESSION_BYTES = 50 * 1024 * 1024;
const SLOT = /^[a-z][a-z0-9-]{0,31}$/;
const SESSION = /^[0-9a-f]{32}$/;
const SENSITIVE = /secret|token|password|authorization|ticket/i;

export function redact(value: unknown): unknown {
	if (Array.isArray(value)) return value.map(redact);
	if (value && typeof value === 'object') {
		return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, SENSITIVE.test(key) ? '[redacted]' : redact(item)]));
	}
	return value;
}

/** Local time with its offset, e.g. 2026-01-31T13:05:09.120+07:00. */
export function localIso(now = new Date()): string {
	const offset = -now.getTimezoneOffset();
	const two = (n: number) => String(Math.floor(Math.abs(n))).padStart(2, '0');
	return new Date(now.getTime() + offset * 60_000).toISOString().slice(0, 23) + `${offset < 0 ? '-' : '+'}${two(offset / 60)}:${two(offset % 60)}`;
}

type Session = { seq: number; bytes: number; stopped: boolean; file: string };

export class Recorder {
	private readonly sessions = new Map<string, Session>();

	constructor(private readonly root: string, private readonly maxBytes = MAX_SESSION_BYTES) {}

	append(slot: string, session: string, tool: string, args: unknown, reply: Reply, ms: number): void {
		if (typeof slot !== 'string' || !SLOT.test(slot) || typeof session !== 'string' || !SESSION.test(session)) return;
		const at = localIso();
		const key = `${slot}/${session}`;
		let state = this.sessions.get(key);
		if (!state) {
			const file = path.join(this.root, at.slice(0, 10), `${slot}-${at.slice(11, 19).replaceAll(':', '')}-${session.slice(0, 8)}.jsonl`);
			this.sessions.set(key, (state = { seq: 0, bytes: 0, stopped: false, file }));
		}
		if (state.stopped) return;
		try {
			let payload: unknown = reply.ok ? reply.result : reply.error;
			const image = (payload as { image?: unknown } | null)?.image;
			if (typeof image === 'string') payload = { ...(payload as object), image: 'sha256(base64):' + createHash('sha256').update(image).digest('hex') };
			const revision = (payload as { revision?: unknown } | null)?.revision ?? null;
			state.seq += 1;
			const row = { t: at, seq: state.seq, slot, session, tool, args: redact(args), ok: reply.ok, [reply.ok ? 'result' : 'error']: redact(payload), ms: Math.round(ms * 1000) / 1000, revision };
			let line = JSON.stringify(row) + '\n';
			if (state.bytes + Buffer.byteLength(line) > this.maxBytes) {
				line = '{"truncated":true}\n';
				state.stopped = true;
			}
			fs.mkdirSync(path.dirname(state.file), { recursive: true });
			fs.appendFileSync(state.file, line);
			state.bytes += Buffer.byteLength(line);
		} catch {
			state.stopped = true;
			console.warn('[silabs] recording stopped for one session: unable to record.');
		}
	}
}
