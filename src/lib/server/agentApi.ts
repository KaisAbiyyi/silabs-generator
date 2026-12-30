import { randomBytes } from 'node:crypto';
import { json } from '@sveltejs/kit';
import { AGENT_LABELS, DEFAULT_AGENT, isAgentId, type AgentId } from '../agents';
import { agent, agentSupportsConsole } from './agent';
import { createLaunchScripts, LaunchError } from './launchScripts';
import { isSameOrigin, sameSecret } from './studio/access';
import { registerClient } from './studio/state';
import { briefRoot, playgroundRoot } from './paths';
import { activeId, BRIEF_ID } from './storage';

export const agentToken = randomBytes(16).toString('hex');
const unavailable = 'Pembukaan terminal otomatis hanya tersedia di Windows. Gunakan pilihan Pakai agent lain.';
type Action = 'status' | 'login' | 'launch' | 'link';

interface ApiOptions {
	token: string;
	supported: boolean;
	agent: Pick<typeof agent, 'status' | 'spawnConsole' | 'linkGlobally'>;
	root: () => string;
	playground: () => string;
	register: (agentId: AgentId) => void;
	activeId: typeof activeId;
	scripts: typeof createLaunchScripts;
}

function problem(message: string, status: number) {
	return json({ error: message }, { status });
}

export function createAgentApi(options: ApiOptions) {
	return async (action: Action, request: Request) => {
		if (request.method !== 'POST' || !sameSecret(request.headers.get('x-silabs-token'), options.token) ||
			!isSameOrigin(request)) return problem('Akses ditolak.', 403);

		// Every action takes one of the fixed agent ids.
		const body = await request.json().catch(() => null);
		let agentId: AgentId = DEFAULT_AGENT;
		if (body?.agent !== undefined) {
			if (!isAgentId(body.agent)) return problem('Agent tidak dikenal.', 400);
			agentId = body.agent;
		}

		if (action === 'status') {
			const fresh = new URL(request.url).searchParams.get('fresh') === '1';
			return json(await options.agent.status(agentId, fresh));
		}
		if (action === 'link') {
			if (agentId !== 'antigravity') return problem('Sambungan cadangan hanya untuk Antigravity.', 400);
			return (await options.agent.linkGlobally()) ? json({}) : problem('Antigravity menolak pengaturan sambungan. Pastikan perintah agy bisa dijalankan, lalu coba lagi.', 502);
		}
		if (!options.supported) {
			// The owner starts the agent by hand then; the registration is what it needs from SILABS.
			if (action === 'launch') try { options.register(agentId); } catch { /* the message below still applies */ }
			return problem(unavailable, 501);
		}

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
		const status = await options.agent.status(agentId);
		try {
			const playground = options.playground();
			let script: string;
			if (action === 'launch') {
				if (options.activeId(root) !== id) return problem('Brief ini belum aktif.', 409);
				if (!status.ready || !status.cli.path) return json(status, { status: 412 });
				try {
					options.register(agentId);
				} catch {
					return json({ ...status, linked: false, ready: false }, { status: 412 });
				}
				script = agentId === 'antigravity'
					? scripts.runAntigravity(id!, playground, status.cli.path)
					: scripts.runClaude(id!, playground, status.cli.path);
			} else {
				if (!status.cli.ok || !status.cli.path) return problem(`Pasang ${AGENT_LABELS[agentId]} terlebih dahulu.`, 412);
				script = agentId === 'antigravity'
					? scripts.loginAntigravity(status.cli.path)
					: scripts.login(status.cli.path);
			}
			await options.agent.spawnConsole('cmd.exe', ['/k', script], {
				cwd: playground, detached: true, stdio: 'ignore', windowsHide: false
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
	playground: playgroundRoot,
	register: registerClient,
	activeId,
	scripts: createLaunchScripts
});
