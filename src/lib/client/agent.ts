import type { AgentStatus } from '$lib/server/agent';

export type { AgentStatus };

export class AgentRequestError extends Error {
	constructor(public status: number, message: string) { super(message); }
}

async function request<T>(path: string, token: string, body?: { briefId: string }): Promise<T> {
	const headers = new Headers({ 'x-silabs-token': token });
	if (body) headers.set('content-type', 'application/json');
	const response = await fetch('/api/agent/' + path, { method: 'POST', headers, body: body && JSON.stringify(body) });
	const payload = await response.json();
	if (!response.ok) {
		throw new AgentRequestError(response.status, payload.error ?? 'Siapkan kembali sambungan ke Editor Sibambo.');
	}
	return payload as T;
}

export function getAgentStatus(token: string, fresh = false) {
	return request<AgentStatus>(fresh ? 'status?fresh=1' : 'status', token);
}

export function launchAgent(token: string, briefId: string) {
	return request<{ launchedAt: string }>('launch', token, { briefId });
}

export function prepareAgent(token: string, action: 'login' | 'start-editor') {
	return request(action, token);
}
