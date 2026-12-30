// Answers one tool call of the stdio MCP process: guide and brief from disk, everything else
// through the hub to the Studio tab.
import { briefResult, readBrief } from './briefReader';
import { failure, MAX_RESULT, renderResult, toolResult, type ToolResult } from './errors.mjs';
import { readGuide } from './guide';
import type { AgentHub } from './hub';
import { logLocalCall } from './localCalls';

export type McpCall = { session?: unknown; slot?: unknown; tool?: unknown; args?: unknown; pid?: unknown };
export type McpFolders = { guide: string; briefs: () => string; sessions: string };

export async function answerMcpCall(hub: AgentHub, folders: McpFolders, call: McpCall): Promise<ToolResult> {
	const args = (call.args ?? {}) as Record<string, unknown>;
	if (call.tool === 'read_guide' || call.tool === 'read_brief') {
		const tool = call.tool;
		let result: ToolResult;
		let ok: boolean;
		let bytes = 0;
		if (tool === 'read_guide') {
			const reply = readGuide(folders.guide, args.topic);
			ok = reply.ok;
			if (reply.ok) bytes = Buffer.byteLength((reply.result as { text: string }).text);
			result = toolResult(reply);
		} else {
			const reply = readBrief(folders.briefs(), args.part ?? 'index');
			ok = reply.ok;
			if (reply.ok) bytes = 'bytes' in reply ? reply.bytes : Buffer.byteLength((('result' in reply ? reply.result : {}) as { text?: string }).text ?? '');
			result = briefResult(reply);
		}
		logLocalCall(folders.sessions, {
			slot: typeof call.slot === 'string' ? call.slot.slice(0, 32) : '',
			pid: typeof call.pid === 'number' ? call.pid : null,
			tool, args: tool === 'read_guide' ? { topic: args.topic ?? null } : { part: args.part ?? 'index' }, ok, bytes
		});
		hub.notify({ type: 'activity', tool, ok, at: Date.now() });
		return result;
	}
	let reply = await hub.call(call.slot, call.session, call.tool, call.args);
	if (Buffer.byteLength(JSON.stringify(reply)) > MAX_RESULT) reply = failure('BUDGET_EXCEEDED', 'Add-on result exceeds 4 MiB');
	return call.tool === 'render_view' ? renderResult(reply) : toolResult(reply);
}
