// Read-only access to the owner's confirmed design brief, ported from service/brief_reader.py.
// No returned string ever contains an absolute path.
import fs from 'node:fs';
import path from 'node:path';
import { failure, toolResult, type Reply, type ToolResult } from './errors.mjs';

const PARTS: Record<string, { file: string; schemas: string[] }> = {
	profile: { file: 'occupant-profile.json', schemas: ['occupant-profile-v1'] },
	site: { file: 'site-context.json', schemas: ['site-context-v1'] },
	program: { file: 'room-program.json', schemas: ['room-program-v1', 'room-program-v2'] },
	story: { file: 'owner-story.json', schemas: ['owner-story-v1'] },
	summary: { file: 'brief-summary.json', schemas: ['brief-summary-v1'] }
};
const NARRATIVE = 'design-brief.md';
const SNAPSHOT = 'site-snapshot.png';
const BRIEF_ID = /^b-\d{8}-\d{6}-[0-9a-f]{4}$/;
const MAX_JSON = 256 * 1024;
const MAX_PNG = 2 * 1024 * 1024;
const MAX_MD = 64 * 1024;
const MAX_ACTIVE = 4 * 1024;
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
export const SNAPSHOT_TEXT = 'Site snapshot: north up, lot outlined, road side highlighted, scale bar bottom-left.';
const MISSING = 'This part of the brief was not saved; the owner may have skipped the stage.';

export type BriefReply =
	| Reply
	| { ok: true; part: 'narrative'; bytes: number; text: string }
	| { ok: true; part: 'snapshot'; mimeType: 'image/png'; bytes: number; png: Buffer };

const invalid = (message: string) => failure('BRIEF_INVALID', message);
const withText = (result: object, text: string): Reply => ({ ok: true, result: { ...result, text } });

const isFile = (file: string) => { try { return fs.statSync(file).isFile(); } catch { return false; } };
const decodeUtf8 = (data: Buffer) => new TextDecoder('utf-8', { fatal: true }).decode(data);

/** Parsed JSON, or null when the file is too large or not JSON. IO errors propagate. */
function readJson(file: string, limit: number): Record<string, unknown> | null {
	if (fs.statSync(file).size > limit) return null;
	const data = fs.readFileSync(file);
	try {
		const value = JSON.parse(decodeUtf8(data));
		return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
	} catch {
		return null;
	}
}

export function readBrief(root: string, part: unknown = 'index'): BriefReply {
	if (typeof part !== 'string' || !(Object.hasOwn(PARTS, part) || ['index', 'narrative', 'snapshot'].includes(part))) {
		return failure('INVALID_REQUEST', 'part must be one of index, narrative, profile, site, program, story, summary, snapshot');
	}
	try {
		if (!root || !fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
			return failure('BRIEF_UNAVAILABLE', 'No brief has been saved yet; ask the owner to finish the SILABS onboarding and press Mulai desain.');
		}
		const activeFile = path.join(root, 'active.json');
		if (!isFile(activeFile)) return failure('BRIEF_UNAVAILABLE', 'The owner has not confirmed a brief yet (Mulai desain).');
		const active = readJson(activeFile, MAX_ACTIVE);
		if (!active || active.schemaVersion !== 'brief-active-v1' || typeof active.briefId !== 'string' || !BRIEF_ID.test(active.briefId)) {
			return invalid('active.json is not a valid brief-active-v1 record.');
		}
		const briefId = active.briefId;
		const dir = path.join(root, briefId);
		if (!fs.existsSync(dir) || fs.lstatSync(dir).isSymbolicLink() || !fs.statSync(dir).isDirectory()
			|| path.dirname(fs.realpathSync(dir)) !== fs.realpathSync(root)) {
			return invalid('The active brief folder is missing or not a plain folder inside the brief root.');
		}
		const present = (file: string) => (isFile(path.join(dir, file)) ? 'present' : 'missing');

		if (part === 'index') {
			const meta = isFile(path.join(dir, 'brief.json')) ? readJson(path.join(dir, 'brief.json'), MAX_JSON) : null;
			const result = {
				briefId,
				createdAt: typeof meta?.createdAt === 'string' ? meta.createdAt : null,
				activatedAt: typeof active.activatedAt === 'string' ? active.activatedAt : null,
				parts: {
					narrative: present(NARRATIVE),
					...Object.fromEntries(Object.entries(PARTS).map(([name, { file }]) => [name, present(file)])),
					snapshot: present(SNAPSHOT)
				}
			};
			return withText(result, JSON.stringify(result, null, 2));
		}
		if (part === 'narrative') {
			const file = path.join(dir, NARRATIVE);
			if (!isFile(file)) return failure('NOT_FOUND', 'This brief has no readable text yet; ask the owner to press Mulai desain again, or read the detail parts.');
			if (fs.statSync(file).size > MAX_MD) return invalid('The design brief text is too large.');
			const data = fs.readFileSync(file);
			try { return { ok: true, part: 'narrative', bytes: data.length, text: decodeUtf8(data) }; }
			catch { return invalid('The design brief text is not UTF-8.'); }
		}
		if (part === 'snapshot') {
			const file = path.join(dir, SNAPSHOT);
			if (!isFile(file)) return failure('NOT_FOUND', MISSING);
			if (fs.statSync(file).size > MAX_PNG) return invalid('The site snapshot is too large.');
			const data = fs.readFileSync(file);
			if (!data.subarray(0, 8).equals(PNG_MAGIC)) return invalid('The site snapshot is not a PNG image.');
			return { ok: true, part: 'snapshot', mimeType: 'image/png', bytes: data.length, png: data };
		}
		const { file, schemas } = PARTS[part];
		if (!isFile(path.join(dir, file))) return failure('NOT_FOUND', MISSING);
		const document = readJson(path.join(dir, file), MAX_JSON);
		if (!document || !schemas.includes(document.schemaVersion as string)) {
			return invalid(`The ${part} part is too large, not JSON, or not ${schemas.join(' / ')}.`);
		}
		return withText({ part, document }, JSON.stringify(document, null, 2));
	} catch {
		return invalid('Brief file could not be read.');
	}
}

export function briefResult(reply: BriefReply): ToolResult {
	if (reply.ok && 'png' in reply) {
		const { png, ...facts } = reply;
		return { content: [{ type: 'image', data: png.toString('base64'), mimeType: 'image/png' }, { type: 'text', text: SNAPSHOT_TEXT }], structuredContent: facts, isError: false };
	}
	if (reply.ok && 'text' in reply) {
		const { text, ...facts } = reply;
		return { content: [{ type: 'text', text }], structuredContent: facts, isError: false };
	}
	return toolResult(reply as Reply);
}
