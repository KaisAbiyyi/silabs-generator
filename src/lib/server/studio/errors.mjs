// Errors and result shapes of the agent tools, ported from sibambo-bomc-builder service/errors.py and
// addon_tools.py. Plain ESM: both the server and the stdio MCP process (no build step) import it.

export const MAX_REQUEST = 256 * 1024;
export const MAX_RESULT = 4 * 1024 * 1024;

/** code -> [retryable, nextAction] */
const CATALOG = {
	EDITOR_OFFLINE: [true, 'Ask the owner to open the Studio page in SILABS and keep that tab open.'],
	EDITOR_TIMEOUT: [true, 'The Studio may still finish; call describe_scene before retrying.'],
	SERVICE_OFFLINE: [true, 'Ask the owner to start SILABS ("bun run dev" in the SILABS folder) and open Studio.'],
	NOT_FOUND: [false, 'Check the requested name; see the list in the message.'],
	BRIEF_UNAVAILABLE: [true, 'Ask the owner to finish the SILABS onboarding and press Mulai desain, then call read_brief again.'],
	BRIEF_INVALID: [false, 'Ask the owner to reopen the brief in SILABS and save it again.'],
	INVALID_REQUEST: [false, 'Fix the request shape against the tool schema and resend.'],
	INVALID_COMMAND: [false, 'Fix the command rejected by the authoring kernel.'],
	BUDGET_EXCEEDED: [false, 'Use fewer or smaller modules; one room per module, at most 8 modules per transaction.'],
	BUSY: [true, 'A write is already in flight for this project; wait retryAfterMs and send writes one at a time.']
};
const RETRY_AFTER_MS = { BUSY: 250 };

export function errorBody(code, message) {
	const [retryable, nextAction] = CATALOG[code] ?? [false, 'Tell the owner.'];
	const body = { code, message: String(message).slice(0, 500), retryable, nextAction };
	if (RETRY_AFTER_MS[code]) body.retryAfterMs = RETRY_AFTER_MS[code];
	return body;
}

export function failure(code, message) {
	return { ok: false, error: errorBody(code, message) };
}

/** One {ok, result|error} reply as an MCP tool result. */
export function toolResult(reply) {
	const result = reply.result;
	const payload = reply.ok && result && typeof result === 'object' && !Array.isArray(result) ? { ...result, ok: true } : reply;
	const text = payload.ok && typeof payload.text === 'string' ? payload.text : JSON.stringify(payload);
	return { content: [{ type: 'text', text }], structuredContent: payload, isError: !reply.ok };
}

/** render_view: the picture travels once, as an image; the structured part only describes it. */
export function renderResult(reply) {
	if (!reply.ok) return toolResult(reply);
	const result = reply.result;
	if (!result || typeof result.image !== 'string' || result.mimeType !== 'image/jpeg') {
		return toolResult(failure('INVALID_COMMAND', 'The Studio returned no picture. Reload the Studio page and try again.'));
	}
	const { image, ...facts } = result;
	return {
		content: [{ type: 'image', data: image, mimeType: 'image/jpeg' }, { type: 'text', text: JSON.stringify(facts) }],
		structuredContent: { ...facts, ok: true },
		isError: false
	};
}
