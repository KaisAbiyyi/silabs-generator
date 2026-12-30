// Server-sent events to the Studio tab: tool calls to run there. Opened with fetch (not EventSource)
// so that the token travels in a header and never in a URL.
import { randomUUID } from 'node:crypto';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { agentToken } from '$lib/server/agentApi';
import { isSameOrigin, sameSecret } from '$lib/server/studio/access';
import type { Tab } from '$lib/server/studio/hub';
import { announce, studio } from '$lib/server/studio/state';

const PING_MS = 20_000;

export const POST: RequestHandler = ({ request }) => {
	if (!sameSecret(request.headers.get('x-silabs-token'), agentToken) || !isSameOrigin(request)) {
		return json({ error: 'Akses ditolak.' }, { status: 403 });
	}
	announce(request);
	const { hub } = studio();
	const encoder = new TextEncoder();
	let tab: Tab;
	let ping: ReturnType<typeof setInterval>;
	const end = () => { clearInterval(ping); hub.detach(tab); };
	const stream = new ReadableStream<Uint8Array>({
		start(controller) {
			const write = (text: string) => controller.enqueue(encoder.encode(text));
			tab = {
				id: randomUUID(),
				send: (event) => write(`data: ${JSON.stringify(event)}\n\n`),
				close: () => { clearInterval(ping); try { controller.close(); } catch { /* already closed */ } }
			};
			tab.send({ type: 'hello', connection: tab.id });
			hub.attach(tab);
			ping = setInterval(() => { try { write(': ping\n\n'); } catch { end(); } }, PING_MS);
		},
		cancel: end
	});
	request.signal.addEventListener('abort', end, { once: true });
	return new Response(stream, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' } });
};
