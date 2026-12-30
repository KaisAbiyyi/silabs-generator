// Design agents SILABS can launch. Shared by client and server: no server imports here.
export const AGENT_IDS = ['claude-code', 'antigravity'] as const;
export type AgentId = (typeof AGENT_IDS)[number];
export const DEFAULT_AGENT: AgentId = 'claude-code';
export const AGENT_LABELS: Record<AgentId, string> = {
	'claude-code': 'Claude Code',
	antigravity: 'Antigravity'
};
export const AGENT_INSTALL_URLS: Record<AgentId, string> = {
	'claude-code': 'https://claude.com/claude-code',
	antigravity: 'https://antigravity.google'
};

export function isAgentId(value: unknown): value is AgentId {
	return (AGENT_IDS as readonly unknown[]).includes(value);
}
