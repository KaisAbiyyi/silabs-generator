// The Studio tab's answer to one tool call.
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { agentToken } from '$lib/server/agentApi';
import { isSameOrigin, sameSecret } from '$lib/server/studio/access';
import { MAX_RESULT } from '$lib/server/studio/errors.mjs';
import { studio } from '$lib/server/studio/state';

export const POST: RequestHandler = async ({ request }) => {
	if (!sameSecret(request.headers.get('x-silabs-token'), agentToken) || !isSameOrigin(request)) {
		return json({ error: 'Akses ditolak.' }, { status: 403 });
	}
	// The frame is at most 4 MiB; the connection id around it adds little.
	const limit = MAX_RESULT + 1024;
	if (Number(request.headers.get('content-length') ?? 0) > limit) return json({ error: 'Hasil terlalu besar.' }, { status: 413 });
	const text = await request.text();
	if (Buffer.byteLength(text) > limit) return json({ error: 'Hasil terlalu besar.' }, { status: 413 });
	let body: { connection?: unknown; frame?: unknown };
	try { body = JSON.parse(text); } catch { return json({ error: 'Bukan JSON.' }, { status: 400 }); }
	const accepted = typeof body?.connection === 'string' && studio().hub.receive(body.connection, body.frame);
	return new Response(null, { status: accepted ? 204 : 409 });
};
