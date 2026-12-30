// The saved house of a brief. Only the SILABS tab itself may read or replace it.
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { agentToken } from '$lib/server/agentApi';
import { fail } from '$lib/server/http';
import { MAX_MODEL, readModel, writeModel } from '$lib/server/modelStore';
import { briefRoot } from '$lib/server/paths';
import { isSameOrigin, sameSecret } from '$lib/server/studio/access';
import { briefDir, StorageError } from '$lib/server/storage';

const denied = () => json({ error: 'Akses ditolak.' }, { status: 403 });

export const GET: RequestHandler = ({ params, request }) => {
	if (!sameSecret(request.headers.get('x-silabs-token'), agentToken)) return denied();
	try {
		const bytes = readModel(briefRoot(), params.id);
		if (!bytes) return new Response(null, { status: 204 });
		return new Response(new Uint8Array(bytes), { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'no-store' } });
	} catch (e) { return fail(e); }
};

export const PUT: RequestHandler = async ({ params, request }) => {
	if (!sameSecret(request.headers.get('x-silabs-token'), agentToken) || !isSameOrigin(request)) return denied();
	try {
		const root = briefRoot();
		briefDir(root, params.id);
		if (Number(request.headers.get('content-length') ?? 0) > MAX_MODEL) throw new StorageError(413, 'model too large');
		return json(writeModel(root, params.id, Buffer.from(await request.arrayBuffer())));
	} catch (e) { return fail(e); }
};
