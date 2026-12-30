export type ErrorBody = { code: string; message: string; retryable: boolean; nextAction: string; retryAfterMs?: number; [key: string]: unknown };
export type Reply = { ok: true; result: unknown } | { ok: false; error: ErrorBody };
export type ToolResult = {
	content: ({ type: 'text'; text: string } | { type: 'image'; data: string; mimeType: string })[];
	structuredContent?: unknown;
	isError: boolean;
};
export const MAX_REQUEST: number;
export const MAX_RESULT: number;
export function errorBody(code: string, message: string): ErrorBody;
export function failure(code: string, message: string): { ok: false; error: ErrorBody };
export function toolResult(reply: Reply): ToolResult;
export function renderResult(reply: Reply): ToolResult;
