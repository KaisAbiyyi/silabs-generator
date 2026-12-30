// read_guide and read_brief are answered without the Studio tab and never reach the session recording.
// One line per call shows the owner that the agent read them (ported from service/local_calls.py).
// Returned content is never written, and logging never breaks a call.
import fs from 'node:fs';
import path from 'node:path';

const jakarta = (now: Date) => new Date(now.getTime() + 7 * 3_600_000).toISOString().slice(0, 23) + '+07:00';

export function logLocalCall(root: string, row: { slot: string; pid: number | null; tool: string; args: unknown; ok: boolean; bytes: number }, now = new Date()): void {
	const at = jakarta(now);
	try {
		const folder = path.join(root, 'local-calls');
		fs.mkdirSync(folder, { recursive: true });
		fs.appendFileSync(path.join(folder, at.slice(0, 10) + '.jsonl'), JSON.stringify({ t: at, ...row }) + '\n');
	} catch { /* best effort */ }
}
