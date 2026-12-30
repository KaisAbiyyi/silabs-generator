import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { claudeMdExcludes, registerAgent, type Registration } from '../../src/lib/server/studio/register';

let root: string;
let options: Registration;
beforeEach(() => {
	root = fs.mkdtempSync(path.join(os.tmpdir(), 'silabs-reg-'));
	options = {
		playground: path.join(root, 'repo', '.silabs', 'playground'), runFile: path.join(root, 'repo', '.silabs', 'run', 'server.json'),
		script: path.join(root, 'repo', 'scripts', 'silabs-mcp.mjs'), execPath: process.execPath, home: path.join(root, 'home')
	};
});
afterEach(() => { fs.rmSync(root, { recursive: true, force: true }); });

const read = (...parts: string[]) => JSON.parse(fs.readFileSync(path.join(options.playground, ...parts), 'utf8'));
const write = (value: unknown, ...parts: string[]) => {
	const file = path.join(options.playground, ...parts);
	fs.mkdirSync(path.dirname(file), { recursive: true });
	fs.writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value));
};

describe('agent registration', () => {
	test('Claude Code gets the silabs server, its permission and no bypass', () => {
		registerAgent('claude-code', options);
		expect(read('.mcp.json')).toEqual({ mcpServers: { silabs: {
			command: process.execPath, args: [options.script], env: { SILABS_RUN_FILE: options.runFile, SILABS_CLIENT_SLOT: 'claude' }
		} } });
		const settings = read('.claude', 'settings.json');
		expect(settings.enabledMcpjsonServers).toEqual(['silabs']);
		expect(settings.permissions).toEqual({ allow: ['mcp__silabs'] });
		expect(JSON.stringify(settings)).not.toMatch(/bypass|dangerously|defaultMode/i);
	});

	test('Antigravity gets its own file and slot', () => {
		registerAgent('antigravity', options);
		expect(read('.agents', 'mcp_config.json').mcpServers.silabs.env).toEqual({ SILABS_RUN_FILE: options.runFile, SILABS_CLIENT_SLOT: 'antigravity' });
		expect(fs.existsSync(path.join(options.playground, '.mcp.json'))).toBe(false);
	});

	test('other servers, permissions and settings are kept, and a second run changes nothing', () => {
		write({ mcpServers: { other: { command: 'x' } }, extra: 1 }, '.mcp.json');
		write({ enabledMcpjsonServers: ['other'], permissions: { allow: ['Read'], deny: ['Bash'] }, model: 'kept', claudeMdExcludes: ['/mine'] }, '.claude', 'settings.json');
		registerAgent('claude-code', options);
		expect(Object.keys(read('.mcp.json').mcpServers)).toEqual(['other', 'silabs']);
		expect(read('.mcp.json').extra).toBe(1);
		const settings = read('.claude', 'settings.json');
		expect(settings).toMatchObject({ model: 'kept', enabledMcpjsonServers: ['other', 'silabs'], permissions: { allow: ['Read', 'mcp__silabs'], deny: ['Bash'] } });
		expect(settings.claudeMdExcludes[0]).toBe('/mine');
		const before = fs.statSync(path.join(options.playground, '.claude', 'settings.json')).mtimeMs;
		registerAgent('claude-code', options);
		expect(fs.statSync(path.join(options.playground, '.claude', 'settings.json')).mtimeMs).toBe(before);
		expect(read('.claude', 'settings.json')).toEqual(settings);
	});

	test('a config that cannot be read is left exactly as it was', () => {
		write('{ broken', '.mcp.json');
		expect(() => registerAgent('claude-code', options)).toThrow();
		expect(fs.readFileSync(path.join(options.playground, '.mcp.json'), 'utf8')).toBe('{ broken');
	});

	test('instructions of the folders above the playground are excluded, the user\'s own are not', () => {
		const home = path.join(root, 'home');
		const excludes = claudeMdExcludes(path.join(home, 'work', 'repo', '.silabs', 'playground'), home);
		const forward = (value: string) => value.replaceAll('\\', '/');
		for (const file of ['work/repo/CLAUDE.md', 'work/repo/AGENTS.md', 'work/AGENTS.md', 'work/repo/.claude/CLAUDE.md', 'work/CLAUDE.local.md', 'CLAUDE.md']) {
			expect(excludes).toContain(`${forward(home)}/${file}`);
		}
		expect(excludes.every((pattern) => !pattern.includes('\\') && !pattern.startsWith(`${forward(home)}/.claude/`))).toBe(true);
		expect(excludes).not.toContain(`${forward(home)}/work/repo/.silabs/playground/CLAUDE.md`);
	});
});
