// One hub and one secret per server process, shared by every route and kept across Vite reloads.
import { randomBytes } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import type { AgentId } from '../../agents';
import { briefRoot, dataRoot, repoRoot, playgroundRoot } from '../paths';
import { AgentHub } from './hub';
import type { McpFolders } from './mcpService';
import { Recorder } from './recorder';
import { requestHost } from './access';
import { writeRunFile } from './runFile';
import { registerAgent, serverEntry } from './register';

type Studio = { hub: AgentHub; secret: string; url: string };

const shared = globalThis as typeof globalThis & { __silabsStudio?: Studio };

export const runFilePath = () => path.join(dataRoot(), 'run', 'server.json');
export const mcpScriptPath = () => path.join(repoRoot(), 'scripts', 'silabs-mcp.mjs');

export function studio(): Studio {
	return (shared.__silabsStudio ??= {
		hub: new AgentHub({ recorder: new Recorder(path.join(dataRoot(), 'sessions')) }),
		secret: randomBytes(32).toString('hex'),
		url: ''
	});
}

export const mcpFolders = (): McpFolders => ({
	guide: path.join(repoRoot(), 'src', 'lib', 'server', 'studio', 'guide'),
	briefs: briefRoot,
	sessions: path.join(dataRoot(), 'sessions')
});

/** Records where this server is reachable, from the loopback Host a request came in on. */
export function announce(request: Request): void {
	const current = studio();
	const port = new URL(`http://${requestHost(request)}`).port || '80';
	const url = `http://127.0.0.1:${port}`;
	if (current.url === url) return;
	try {
		writeRunFile(runFilePath(), { url, secret: current.secret, pid: process.pid });
		current.url = url;
	} catch (error) {
		console.warn(`[silabs] the agent run file could not be written (${(error as NodeJS.ErrnoException).code ?? 'error'}).`);
	}
}

/** The same server, for Antigravity's computer-wide settings. */
export const globalServer = () => serverEntry('antigravity', { runFile: runFilePath(), script: mcpScriptPath(), execPath: process.execPath });

/** Registers SILABS's MCP server for one agent in the playground (plan D8). */
export function registerClient(agentId: AgentId): void {
	registerAgent(agentId, {
		playground: playgroundRoot(), runFile: runFilePath(), script: mcpScriptPath(), execPath: process.execPath, home: os.homedir()
	});
}

