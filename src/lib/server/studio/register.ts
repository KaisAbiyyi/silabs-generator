// Registers the "silabs" MCP server in the agent's playground, for Claude Code and Antigravity
// (the file shapes follow sibambo-editor tooling/local-demo/lib.mjs). Existing keys are kept, no
// permission-bypass flag is ever written, and a config that cannot be read is left untouched.
import fs from 'node:fs';
import path from 'node:path';
import type { AgentId } from '../../agents';
import { renameWithRetry } from '../storage';

export const SERVER_NAME = 'silabs';

export type Registration = {
	playground: string;
	/** The private file the MCP process reads to find the server. */
	runFile: string;
	script: string;
	execPath: string;
	home: string;
};

const CONFIG: Record<AgentId, { file: string[]; slot: string }> = {
	'claude-code': { file: ['.mcp.json'], slot: 'claude' },
	antigravity: { file: ['.agents', 'mcp_config.json'], slot: 'antigravity' }
};

const list = (value: unknown, ...add: string[]) => [...new Set([...(Array.isArray(value) ? value : []), ...add])];

/**
 * The playground sits inside this repository, so the instructions of the repository and of the
 * folders above it would otherwise steer the design agent. The user's own ~/.claude stays.
 */
export function claudeMdExcludes(playground: string, home: string): string[] {
	const forward = (file: string) => file.split(path.sep).join('/');
	const userFolder = forward(path.join(home, '.claude')) + '/';
	const excludes: string[] = [];
	for (let folder = path.dirname(path.resolve(playground)); ; folder = path.dirname(folder)) {
		const base = forward(folder).replace(/\/$/, '');
		for (const name of ['CLAUDE.md', 'CLAUDE.local.md', 'AGENTS.md', '.claude/CLAUDE.md', '.claude/AGENTS.md', '.claude/rules/**']) {
			const pattern = `${base}/${name}`;
			if (!pattern.startsWith(userFolder)) excludes.push(pattern);
		}
		if (path.dirname(folder) === folder) return excludes;
	}
}

function readConfig(file: string): Record<string, any> {
	let text: string;
	try {
		text = fs.readFileSync(file, 'utf8');
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === 'ENOENT') return {};
		throw error;
	}
	const value = JSON.parse(text);
	if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('not a JSON object');
	return value;
}

function writeConfig(file: string, value: unknown): void {
	const text = JSON.stringify(value, null, 2) + '\n';
	try {
		if (fs.readFileSync(file, 'utf8') === text) return;
	} catch { /* not there yet */ }
	fs.mkdirSync(path.dirname(file), { recursive: true });
	const temporary = `${file}.${process.pid}.tmp`;
	fs.writeFileSync(temporary, text);
	renameWithRetry(temporary, file);
}

/** How an agent starts the MCP server. */
export function serverEntry(agent: AgentId, { execPath, script, runFile }: Pick<Registration, 'execPath' | 'script' | 'runFile'>) {
	return { command: execPath, args: [script], env: { SILABS_RUN_FILE: runFile, SILABS_CLIENT_SLOT: CONFIG[agent].slot } };
}

/** Writes one agent's registration; throws when an existing config cannot be merged. */
export function registerAgent(agent: AgentId, options: Registration): void {
	fs.mkdirSync(options.playground, { recursive: true });
	const { file } = CONFIG[agent];
	const mcpFile = path.join(options.playground, ...file);
	const config = readConfig(mcpFile);
	writeConfig(mcpFile, {
		...config,
		mcpServers: {
			...config.mcpServers,
			[SERVER_NAME]: serverEntry(agent, options)
		}
	});
	if (agent !== 'claude-code') return;
	const settingsFile = path.join(options.playground, '.claude', 'settings.json');
	const settings = readConfig(settingsFile);
	writeConfig(settingsFile, {
		...settings,
		enabledMcpjsonServers: list(settings.enabledMcpjsonServers, SERVER_NAME),
		permissions: { ...settings.permissions, allow: list(settings.permissions?.allow, `mcp__${SERVER_NAME}`) },
		claudeMdExcludes: list(settings.claudeMdExcludes, ...claudeMdExcludes(options.playground, options.home))
	});
}
