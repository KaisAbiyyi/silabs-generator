// The "silabs" MCP server over stdio. It lists the tools and forwards every call to the running
// SILABS server, which holds no model either: the model lives in the owner's Studio tab.
// Nothing but protocol frames may go to stdout.
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { failure, MAX_REQUEST, toolResult } from '../src/lib/server/studio/errors.mjs';
import { INSTRUCTIONS, TOOLS } from '../src/lib/server/studio/tools.mjs';

const CALL_TIMEOUT = 130_000;
const MAX_REPLY = 6 * 1024 * 1024;
const session = randomBytes(16).toString('hex');
const slot = process.env.SILABS_CLIENT_SLOT || 'agent';

const offline = () => toolResult(failure('SERVICE_OFFLINE', 'SILABS is not running. Ask the owner to start it with "bun run dev" in the SILABS folder and open Studio.'));

/** Re-read on every call, so a restarted server is found again. Only a loopback address is accepted. */
function discover() {
	const raw = fs.readFileSync(process.env.SILABS_RUN_FILE ?? '');
	if (raw.length > 4096) throw new Error('run file too large');
	const info = JSON.parse(raw.toString('utf8'));
	if (Object.keys(info).sort().join(',') !== 'pid,secret,url' || !/^http:\/\/127\.0\.0\.1:\d{1,5}$/.test(info.url)
		|| typeof info.secret !== 'string' || info.secret.length !== 64) throw new Error('bad run file');
	return info;
}

async function forward(tool, args) {
	const body = JSON.stringify({ session, slot, tool, args, pid: process.pid });
	if (Buffer.byteLength(body) > MAX_REQUEST) return toolResult(failure('BUDGET_EXCEEDED', 'Add-on request exceeds 256 KiB'));
	try {
		const { url, secret } = discover();
		const response = await fetch(`${url}/api/studio/mcp`, {
			method: 'POST',
			headers: { 'content-type': 'application/json', 'x-silabs-secret': secret },
			body,
			redirect: 'error',
			signal: AbortSignal.timeout(CALL_TIMEOUT)
		});
		if (!response.ok) return offline();
		const text = await response.text();
		if (text.length > MAX_REPLY) return offline();
		const result = JSON.parse(text);
		return Array.isArray(result?.content) && typeof result.isError === 'boolean' ? result : offline();
	} catch (error) {
		if (error?.name === 'TimeoutError') return toolResult(failure('EDITOR_TIMEOUT', 'The Studio may still finish; call describe_scene before retrying'));
		return offline();
	}
}

const server = new McpServer({ name: 'silabs', version: '1.0.0' }, { instructions: INSTRUCTIONS });
for (const [name, tool] of Object.entries(TOOLS)) {
	server.registerTool(name, { description: tool.description, inputSchema: tool.input(z) }, (args) => forward(name, args));
}
await server.connect(new StdioServerTransport());
