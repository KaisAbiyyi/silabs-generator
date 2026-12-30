import type { Handle, ServerInit } from '@sveltejs/kit';
import { briefRoot } from '$lib/server/paths';
import { isLoopbackRequest } from '$lib/server/studio/access';
import { announce, studio } from '$lib/server/studio/state';

// Resolve the brief root once at start; a C: root in strict mode throws and stops the server (plan D10).
export const init: ServerInit = async () => {
	const root = briefRoot();
	console.log(`[silabs-generator] brief root: ${root}`);
};

// SILABS is a local app: a page that reaches it under another host name gets nothing.
export const handle: Handle = ({ event, resolve }) => {
	if (!isLoopbackRequest(event.request)) return new Response('Akses ditolak.', { status: 403 });
	// The first page tells the agent's MCP process where this server is.
	if (!studio().url && event.request.method === 'GET') announce(event.request);
	return resolve(event);
};
