// Brief storage on disk (plan D3, C-STO). Validate → write *.tmp in the same directory → rename.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { validate, type SchemaId } from '../schemas/validate';
import { APP, DATA_CLASS, jakartaIso, jakartaStamp } from '../onboarding/meta';
import { compileDesignBrief, MAX_NARRATIVE } from '../onboarding/designBrief';
import type { OccupantProfile } from '../onboarding/signals';
import type { SiteContext } from '../onboarding/site';
import type { RoomProgram } from '../onboarding/program';
import type { OwnerStory } from '../onboarding/story';
import type { SummaryItem } from '../onboarding/summary';

export const BRIEF_ID = /^b-\d{8}-\d{6}-[0-9a-f]{4}$/;
export const MAX_JSON = 256 * 1024;
export const MAX_PNG = 2 * 1024 * 1024;
export const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export const PARTS = {
	profile: { file: 'occupant-profile.json', schema: 'occupant-profile-v1' },
	site: { file: 'site-context.json', schema: 'site-context-v1' },
	program: { file: 'room-program.json', schema: 'room-program-v2' },
	story: { file: 'owner-story.json', schema: 'owner-story-v1' },
	summary: { file: 'brief-summary.json', schema: 'brief-summary-v1' }
} as const satisfies Record<string, { file: string; schema: SchemaId }>;
export type JsonPart = keyof typeof PARTS;
/** The brief's house, written by modelStore. */
export const MODEL_FILE = 'model.bomc';
export const SNAPSHOT_FILE = 'site-snapshot.png';

export class StorageError extends Error {
	constructor(public status: 400 | 404 | 413 | 422, message: string, public details?: unknown) { super(message); }
}

export function isJsonPart(p: string): p is JsonPart { return Object.hasOwn(PARTS, p); }

const RENAME_ATTEMPTS = 5;
const RENAME_RETRY_CODES = new Set(['EPERM', 'EBUSY', 'EACCES']);

function sleepSync(ms: number): void {
	Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

// Windows refuses to replace a file while another process has it open; retry briefly.
export function renameWithRetry(from: string, to: string, rename: (from: string, to: string) => void = fs.renameSync, sleep: (ms: number) => void = sleepSync): void {
	for (let attempt = 1; ; attempt++) {
		try {
			rename(from, to);
			return;
		} catch (e) {
			if (attempt >= RENAME_ATTEMPTS || !RENAME_RETRY_CODES.has((e as NodeJS.ErrnoException).code ?? '')) throw e;
			sleep(20 * 2 ** (attempt - 1));
		}
	}
}

function writeAtomic(file: string, data: string | Buffer): void {
	const tmp = `${file}.tmp`;
	fs.writeFileSync(tmp, data);
	try {
		renameWithRetry(tmp, file);
	} catch (e) {
		try { fs.rmSync(tmp); } catch { /* keep the original error */ }
		throw e;
	}
}

export function briefDir(root: string, id: string, mustExist = true): string {
	if (typeof id !== 'string' || !BRIEF_ID.test(id)) throw new StorageError(400, 'invalid brief id');
	const dir = path.join(root, id);
	if (path.dirname(dir) !== path.resolve(root)) throw new StorageError(400, 'invalid brief id');
	if (mustExist && !(fs.existsSync(dir) && fs.statSync(dir).isDirectory())) throw new StorageError(404, 'brief not found');
	return dir;
}

export function newBriefId(now = new Date()): string {
	return `b-${jakartaStamp(now)}-${crypto.randomBytes(2).toString('hex')}`;
}

export function createBrief(root: string, now = new Date()) {
	fs.mkdirSync(root, { recursive: true });
	let id = newBriefId(now);
	while (fs.existsSync(path.join(root, id))) id = newBriefId(now);
	const dir = briefDir(root, id, false);
	fs.mkdirSync(dir);
	const doc = { schemaVersion: 'brief-v1', briefId: id, createdAt: jakartaIso(now), dataClass: DATA_CLASS, app: { name: APP.name, version: APP.version } };
	const v = validate('brief-v1', doc);
	if (!v.ok) throw new StorageError(422, 'schema', v.errors);
	writeAtomic(path.join(dir, 'brief.json'), JSON.stringify(doc, null, 2));
	return doc;
}

export function writePart(root: string, id: string, part: JsonPart, doc: unknown): void {
	const dir = briefDir(root, id);
	const v = validate(PARTS[part].schema, doc);
	if (!v.ok) throw new StorageError(422, 'schema', v.errors);
	const text = JSON.stringify(doc, null, 2);
	if (Buffer.byteLength(text) > MAX_JSON) throw new StorageError(413, 'document too large');
	writeAtomic(path.join(dir, PARTS[part].file), text);
}

export function writeSnapshot(root: string, id: string, png: Buffer): void {
	const dir = briefDir(root, id);
	if (png.length > MAX_PNG) throw new StorageError(413, 'snapshot too large');
	if (png.length < 8 || !png.subarray(0, 8).equals(PNG_MAGIC)) throw new StorageError(400, 'snapshot must be a PNG');
	writeAtomic(path.join(dir, SNAPSHOT_FILE), png);
}

export function readPart(root: string, id: string, part: JsonPart): unknown | null {
	const file = path.join(briefDir(root, id), PARTS[part].file);
	if (!fs.existsSync(file)) return null;
	const doc = JSON.parse(fs.readFileSync(file, 'utf8'));
	const schema: SchemaId =
		part === 'program' && doc?.schemaVersion === 'room-program-v1'
			? 'room-program-v1'
			: PARTS[part].schema;
	const v = validate(schema, doc);
	if (!v.ok) throw new StorageError(422, 'schema', v.errors);
	return doc;
}

export function readBrief(root: string, id: string) {
	const dir = briefDir(root, id);
	const brief = JSON.parse(fs.readFileSync(path.join(dir, 'brief.json'), 'utf8'));
	const parts = Object.fromEntries(Object.keys(PARTS).map((p) => [p, readPart(root, id, p as JsonPart)]));
	return { brief, parts, snapshot: fs.existsSync(path.join(dir, SNAPSHOT_FILE)), active: activeId(root) === id };
}

export function readNarrative(root: string, id: string): string | null {
	const file = path.join(briefDir(root, id), 'design-brief.md');
	return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
}

export function listBriefs(root: string) {
	if (!fs.existsSync(root)) return [];
	const active = activeId(root);
	return fs.readdirSync(root)
		.filter((n) => BRIEF_ID.test(n) && fs.statSync(path.join(root, n)).isDirectory())
		.sort().reverse()
		.map((id) => ({ briefId: id, active: id === active, model: fs.existsSync(path.join(root, id, MODEL_FILE)), parts: Object.fromEntries(Object.entries(PARTS).map(([k, v]) => [k, fs.existsSync(path.join(root, id, v.file))])) }));
}

export function activeId(root: string): string | null {
	const f = path.join(root, 'active.json');
	if (!fs.existsSync(f)) return null;
	try { return JSON.parse(fs.readFileSync(f, 'utf8')).briefId ?? null; } catch { return null; }
}

export function activate(root: string, id: string, now = new Date()) {
	const dir = briefDir(root, id);
	const has = (f: string) => fs.existsSync(path.join(dir, f));
	if (!(has(PARTS.profile.file) || has(PARTS.site.file) || has(PARTS.program.file)) || !has(PARTS.summary.file)) {
		throw new StorageError(422, 'brief needs a summary and at least one stage before activation');
	}
	const doc = { schemaVersion: 'brief-active-v1', briefId: id, activatedAt: jakartaIso(now) };
	const v = validate('brief-active-v1', doc);
	if (!v.ok) throw new StorageError(422, 'schema', v.errors);
	const md = compileDesignBrief({
		briefId: id, compiledAt: doc.activatedAt,
		profile: readPart(root, id, 'profile') as OccupantProfile | null,
		site: readPart(root, id, 'site') as SiteContext | null,
		program: readPart(root, id, 'program') as RoomProgram | null,
		story: readPart(root, id, 'story') as OwnerStory | null,
		summary: readPart(root, id, 'summary') as { items: SummaryItem[] } | null
	});
	if (Buffer.byteLength(md) > MAX_NARRATIVE) throw new StorageError(413, 'design brief too large');
	writeAtomic(path.join(dir, 'design-brief.md'), md);
	writeAtomic(path.join(root, 'active.json'), JSON.stringify(doc, null, 2));
	return doc;
}

export function deleteBrief(root: string, id: string): void {
	const dir = briefDir(root, id);
	fs.rmSync(dir, { recursive: true });
	if (activeId(root) === id) fs.rmSync(path.join(root, 'active.json'));
}

export function cacheDir(root: string, id: string): string {
	const d = path.join(briefDir(root, id), 'cache');
	fs.mkdirSync(d, { recursive: true });
	return d;
}
