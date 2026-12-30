export type Connection = 'connecting' | 'connected' | 'superseded' | 'offline';
export type StudioActivity = { key: string; at: number; tool: string; outcome: 'ok' | 'rejected' | 'committed'; code: string | null };
