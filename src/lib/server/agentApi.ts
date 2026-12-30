import { randomBytes } from 'node:crypto';
import { json } from '@sveltejs/kit';
import { AGENT_LABELS, DEFAULT_AGENT, isAgentId, type AgentId } from '../agents';
import { agent, agentPaths, agentSupportsConsole } from './agent';
import { createLaunchScripts, LaunchError } from './launchScripts';
import { briefRoot } from './paths';
import { activeId, BRIEF_ID } from './storage';

export const agentToken = randomBytes(16).toString('hex');
const origins = new Set(['http://127.0.0.1:5176', 'http://localhost:5176']);
const unavailable = 'Pembukaan terminal otomatis hanya tersedia di Windows. Gunakan pilihan Pakai agent lain.';
type Action = 'status' | 'login' | 'start-editor' | 'launch';

interface ApiOptions {
	token: string;
	supported: boolean;
	agent: Pick<typeof agent, 'status' | 'spawnConsole'>;
	root: () => string;
	paths: () => ReturnType<typeof agentPaths>;
	activeId: typeof activeId;
	scripts: typeof createLaunchScripts;
}

function problem(message: string, status: number) {
	return json({ error: message }, { status });
}

export function createAgentApi(options: ApiOptions) {
	return async (action: Action, request: Request) => {
		if (request.method !== 'POST' || request.headers.get('x-silabs-token') !== options.token ||
			!origins.has(request.headers.get('origin') ?? '')) return problem('Akses ditolak.', 403);

		// start-editor does not depend on an agent; every other action takes one of the fixed ids.
		const body = action === 'start-editor' ? null : await request.json().catch(() => null);
		let agentId: AgentId = DEFAULT_AGENT;
		if (body?.agent !== undefined) {
			if (!isAgentId(body.agent)) return problem('Agent tidak dikenal.', 400);
			agentId = body.agent;
		}

		if (action === 'status') {
			const fresh = new URL(request.url).searchParams.get('fresh') === '1';
			return json(await options.agent.status(agentId, fresh));
		}
		if (!options.supported) return problem(unavailable, 501);

		const root = options.root();
		const scripts = options.scripts(root);
		let id: string | undefined;
		if (action === 'launch') {
			if (typeof body?.briefId !== 'string' || !BRIEF_ID.test(body.briefId)) {
				return problem('Brief tidak valid.', 400);
			}
			id = body.briefId;
			if (options.activeId(root) !== id) return problem('Brief ini belum aktif.', 409);
		}
		const status = await options.agent.status(agentId, action === 'start-editor');
		try {
			const { playground, editorRoot } = options.paths();
			let script: string;
			let cwd = playground;
			if (action === 'launch') {
				if (options.activeId(root) !== id) return problem('Brief ini belum aktif.', 409);
				if (!status.ready || !status.cli.path) return json(status, { status: 412 });
				script = agentId === 'antigravity'
					? scripts.runAntigravity(id!, playground, status.cli.path)
					: scripts.runClaude(id!, playground, status.cli.path);
			} else if (action === 'start-editor') {
				if (status.stack) return problem('Editor sudah menyala.', 409);
				script = scripts.startEditor(editorRoot);
				cwd = editorRoot;
			} else {
				if (!status.cli.ok || !status.cli.path) return problem(`Pasang ${AGENT_LABELS[agentId]} terlebih dahulu.`, 412);
				script = agentId === 'antigravity'
					? scripts.loginAntigravity(status.cli.path)
					: scripts.login(status.cli.path);
			}
			await options.agent.spawnConsole('cmd.exe', ['/k', script], {
				cwd, detached: true, stdio: 'ignore', windowsHide: false
			});
			return json(action === 'launch' ? { launchedAt: new Date().toISOString() } : {}, { status: 202 });
		} catch (error) {
			if (error instanceof LaunchError) return problem(error.message, error.status);
			throw error;
		}
	};
}

export const agentApi = createAgentApi({
	token: agentToken,
	supported: agentSupportsConsole,
	agent,
	root: briefRoot,
	paths: agentPaths,
	activeId,
	scripts: createLaunchScripts
});
