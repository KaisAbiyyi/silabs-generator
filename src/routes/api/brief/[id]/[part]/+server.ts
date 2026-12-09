import { json } from '@sveltejs/kit';
import fs from 'node:fs';
import path from 'node:path';
import type { RequestHandler } from './$types';
import { briefRoot } from '$lib/server/paths';
import { briefDir, isJsonPart, MAX_JSON, MAX_PNG, readPart, SNAPSHOT_FILE, StorageError, writePart, writeSnapshot } from '$lib/server/storage';
import { fail } from '$lib/server/http';

export const GET: RequestHandler = ({ params }) => {
	try {
		if (params.part === 'snapshot') {
			const file = path.join(briefDir(briefRoot(), params.id), SNAPSHOT_FILE);
			if (!fs.existsSync(file)) return json({ error: 'not found' }, { status: 404 });
			return new Response(fs.readFileSync(file), { headers: { 'content-type': 'image/png' } });
		}
		if (!isJsonPart(params.part)) return json({ error: 'invalid part' }, { status: 400 });
		const doc = readPart(briefRoot(), params.id, params.part);
		return doc === null ? json({ error: 'not found' }, { status: 404 }) : json(doc);
	} catch (e) { return fail(e); }
};

export const PUT: RequestHandler = async ({ params, request }) => {
	try {
		const root = briefRoot();
		briefDir(root, params.id);
		const len = Number(request.headers.get('content-length') ?? 0);
		if (params.part === 'snapshot') {
			if (len > MAX_PNG) throw new StorageError(413, 'snapshot too large');
			writeSnapshot(root, params.id, Buffer.from(await request.arrayBuffer()));
			return new Response(null, { status: 204 });
		}
		if (!isJsonPart(params.part)) return json({ error: 'invalid part' }, { status: 400 });
		if (len > MAX_JSON * 2) throw new StorageError(413, 'document too large');
		const doc = JSON.parse(await request.text());
		writePart(root, params.id, params.part, doc);
		return new Response(null, { status: 204 });
	} catch (e) { return fail(e); }
};
