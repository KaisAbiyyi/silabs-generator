// The browser side of the controller's dependencies.
import { AuthoringClient } from '../engine/authoring/bomc-authoring-client';
import { loadE4InWorker } from '../engine/e4-import/e4-worker-client';
import type { StudioDeps } from './controller';

export function browserDeps(host: HTMLElement, briefId: string, token: () => string): StudioDeps {
	const url = `/api/brief/${briefId}/model`;
	const headers = () => ({ 'x-silabs-token': token() });
	const fail = async (response: Response) => {
		const body = await response.json().catch(() => null);
		return new Error(body?.error ?? body?.message ?? `server menjawab ${response.status}`);
	};
	return {
		createClient: () => new AuthoringClient({ sessionId: crypto.randomUUID(), documentIdFactory: () => crypto.randomUUID() }),
		mountViewport: async (input) => {
			// Three.js is only fetched here, on the Studio page.
			const { PreparedSceneViewport } = await import('../engine/viewport');
			const element = document.createElement('div');
			element.className = 'studio-surface';
			host.append(element);
			try {
				return { viewport: await PreparedSceneViewport.mount(element, input), remove: () => element.remove() };
			} catch (cause) {
				element.remove();
				throw cause;
			}
		},
		loadPreview: (buffer, sourceName) => loadE4InWorker(buffer, sourceName),
		store: {
			load: async () => {
				const response = await fetch(url, { headers: headers(), cache: 'no-store' });
				if (response.status === 204) return null;
				if (!response.ok) throw await fail(response);
				return response.arrayBuffer();
			},
			save: async (bytes) => {
				const response = await fetch(url, { method: 'PUT', headers: { ...headers(), 'content-type': 'application/octet-stream' }, body: bytes });
				if (!response.ok) throw await fail(response);
			}
		},
		download: (bytes, fileName) => {
			const href = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/octet-stream' }));
			const anchor = document.createElement('a');
			anchor.href = href;
			anchor.download = fileName;
			document.body.append(anchor);
			anchor.click();
			anchor.remove();
			setTimeout(() => URL.revokeObjectURL(href), 0);
		}
	};
}
