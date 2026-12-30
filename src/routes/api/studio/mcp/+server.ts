// The stdio MCP process forwards every tool call here. It proves itself with the run-file secret.
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { sameSecret } from '$lib/server/studio/access';
import { failure, MAX_REQUEST, toolResult } from '$lib/server/studio/errors.mjs';
import { answerMcpCall } from '$lib/server/studio/mcpService';
import { mcpFolders, studio } from '$lib/server/studio/state';

export const POST: RequestHandler = async ({ request }) => {
	const current = studio();
	// Refused without detail: no oracle about what was wrong.
	if (!sameSecret(request.headers.get('x-silabs-secret'), current.secret)) return new Response(null, { status: 403 });
	const text = await request.text();
	// The envelope adds slot, session and pid to at most 256 KiB of arguments.
	if (Buffer.byteLength(text) > MAX_REQUEST + 1024) return json(toolResult(failure('BUDGET_EXCEEDED', 'Add-on request exceeds 256 KiB')));
	let call: unknown;
	try { call = JSON.parse(text); } catch { return new Response(null, { status: 400 }); }
	if (!call || typeof call !== 'object') return new Response(null, { status: 400 });
	return json(await answerMcpCall(current.hub, mcpFolders(), call));
};
