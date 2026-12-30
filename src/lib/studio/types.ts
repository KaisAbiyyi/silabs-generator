import type { AgentId } from '../agents';
export type Connection = 'connecting' | 'connected' | 'superseded' | 'offline';
export type StudioActivity = { key: string; at: number; tool: string; outcome: 'ok' | 'rejected' | 'committed'; code: string | null };

export type LaunchState = {
	agent: AgentId;
	phase: 'starting' | 'started' | 'not-ready' | 'unsupported' | 'failed';
	message?: string;
};
