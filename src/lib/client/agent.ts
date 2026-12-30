import type { AgentId } from '$lib/agents';
import type { AgentStatus } from '$lib/server/agent';

export type { AgentStatus };

export class AgentRequestError extends Error {
	constructor(public status: number, message: string) { super(message); }
}

async function request<T>(path: string, token: string, body?: { agent: AgentId; briefId?: string }): Promise<T> {
	const headers = new Headers({ 'x-silabs-token': token });
	if (body) headers.set('content-type', 'application/json');
	const response = await fetch('/api/agent/' + path, { method: 'POST', headers, body: body && JSON.stringify(body) });
	const payload = await response.json();
	if (!response.ok) {
		throw new AgentRequestError(response.status, payload.error ?? 'Permintaan ke SILABS gagal.');
	}
	return payload as T;
}

export function getAgentStatus(token: string, agent: AgentId, fresh = false) {
	return request<AgentStatus>(fresh ? 'status?fresh=1' : 'status', token, { agent });
}

export function launchAgent(token: string, agent: AgentId, briefId: string) {
	return request<{ launchedAt: string }>('launch', token, { agent, briefId });
}

/** Adds SILABS to Antigravity's computer-wide MCP settings. */
export function linkAntigravity(token: string) {
	return request('link', token, { agent: 'antigravity' });
}

export function loginAgent(token: string, agent: AgentId) {
	return request('login', token, { agent });
}
