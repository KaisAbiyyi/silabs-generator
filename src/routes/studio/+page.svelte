<script lang="ts">
	// Studio: the house in 3D, and what the design agent is doing to it (plan D10-D12).
	import { onMount } from 'svelte';
	import { Axis3d, Hand, Maximize, Rotate3d } from '@lucide/svelte';
	import { beforeNavigate, goto, invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { AGENT_LABELS, isAgentId, type AgentId } from '$lib/agents';
	import { AgentRequestError, launchAgent } from '$lib/client/agent';
	import { briefIdFromUrl } from '$lib/client/draft.svelte';
	import FloorPlanPanel from '$lib/engine/agent/FloorPlanPanel.svelte';
	import { browserDeps } from '$lib/studio/browser';
	import { StudioController, type StudioState } from '$lib/studio/controller';
	import { StudioLink, type ServerActivity } from '$lib/studio/link';
	import LaunchNotice from '$lib/studio/LaunchNotice.svelte';
	import StudioPanel from '$lib/studio/StudioPanel.svelte';
	import { stepOf } from '$lib/studio/progress';
	import type { Connection, LaunchState, StudioActivity } from '$lib/studio/types';

	const briefId = $derived(briefIdFromUrl(page.url));

	let host: HTMLDivElement;
	let fileInput: HTMLInputElement;
	let studio = $state.raw<StudioState | null>(null);
	let controller: StudioController | null = null;
	let link: StudioLink | null = null;
	let connection = $state<Connection>('connecting');
	let serverActivity = $state.raw<ServerActivity[]>([]);
	let showPlan = $state(false);
	let showPanel = $state(false);
	let chosen = $state<AgentId | null>(null);
	let launch = $state.raw<LaunchState | null>(null);
	/** The agent still to be started for this visit; not reactive, so it is taken exactly once. */
	let pending: AgentId | null = null;
	const agentName = $derived(chosen ? AGENT_LABELS[chosen] : 'Agent desain');

	const ready = $derived(studio?.phase === 'ready');
	const editable = $derived(ready && studio?.kind === 'authoring');
	// Tool calls the tab ran, and the ones the server answered itself, newest first.
	const activity = $derived<StudioActivity[]>([
		...(studio?.agent?.activity ?? []).map((item, index) => ({ key: `tab-${item.at}-${index}`, at: item.at, tool: item.tool, outcome: item.outcome, code: item.code })),
		...serverActivity.map((item, index) => ({ key: `server-${item.at}-${index}`, at: item.at, tool: item.tool, outcome: item.ok ? 'ok' as const : 'rejected' as const, code: null }))
	].sort((a, b) => b.at - a.at));

	// The activity list is short-lived, so the steps already reached are kept here.
	let reached = $state.raw<ReadonlySet<number>>(new Set());
	$effect(() => {
		const steps = activity.filter((item) => item.outcome !== 'rejected').map((item) => stepOf(item.tool)).filter((step) => step !== null);
		if (steps.some((step) => !reached.has(step))) reached = new Set([...reached, ...steps]);
	});

	// An agent that was opened but never called a tool most likely did not find the MCP server.
	const SILENT_MS = 120_000;
	let silent = $state(false);
	const waiting = $derived(launch?.phase === 'started' && launch.agent === 'antigravity' && activity.length === 0);
	$effect(() => {
		silent = false;
		if (!waiting) return;
		const timer = setTimeout(() => (silent = true), SILENT_MS);
		return () => clearTimeout(timer);
	});

	onMount(() => {
		if (!briefId) return;
		const wanted = page.url.searchParams.get('launch');
		if (isAgentId(wanted)) pending = chosen = wanted;
		const token = () => page.data.agentToken as string;
		const current = new StudioController(browserDeps(host, briefId, token), (next) => (studio = next));
		const tab = new StudioLink({
			handle: (call) => current.handleAgentCall(call),
			changed: (next) => (connection = next),
			activity: (item) => (serverActivity = [...serverActivity, item].slice(-50)),
			token,
			refreshToken: invalidateAll
		});
		controller = current;
		link = tab;
		// The agent may call only after there is a document to answer from.
		let closed = false;
		void current.start().then(() => { if (!closed) tab.connect(); });
		return () => { closed = true; controller = null; link = null; tab.dispose(); current.dispose(); };
	});

	// The agent starts only when this tab can answer it: a document it may edit, and connected.
	$effect(() => {
		if (!(connection === 'connected' && editable) || !pending) return;
		const agent = pending;
		pending = null;
		void startAgent(agent);
	});

	async function startAgent(agent: AgentId) {
		const id = briefId;
		if (!id) return;
		launch = { agent, phase: 'starting' };
		try {
			// Gone from the address before the request, so that a reload cannot start a second agent.
			if (page.url.searchParams.has('launch')) {
				const url = new URL(page.url);
				url.searchParams.delete('launch');
				await goto(url, { replaceState: true, keepFocus: true, noScroll: true });
			}
			await launchAgent(page.data.agentToken as string, agent, id);
			launch = { agent, phase: 'started' };
		} catch (cause) {
			const status = cause instanceof AgentRequestError ? cause.status : 0;
			// A restarted server has a new token; fetch it so that "Coba lagi" works.
			if (status === 403) await invalidateAll();
			const phase = status === 412 ? 'not-ready' : status === 501 ? 'unsupported' : 'failed';
			launch = { agent, phase, message: cause instanceof Error ? cause.message : String(cause) };
		}
	}

	beforeNavigate((navigation) => {
		// Staying in the Studio of this brief (dropping ?launch) keeps the document.
		const to = navigation.to?.url;
		if (navigation.type !== 'leave' && to?.pathname === page.url.pathname && to.searchParams.get('brief') === briefId) return;
		if (!studio?.unsaved) return;
		// For a reload or a closed tab, cancel() makes the browser show its own warning.
		if (navigation.type === 'leave' || !confirm('Model belum disimpan. Tetap tinggalkan halaman?')) navigation.cancel();
	});

	async function openFile(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file || !controller) return;
		if (studio?.unsaved && !confirm('Model belum disimpan. Buka file lain?')) return;
		showPlan = false;
		await controller.openFile(file);
	}
</script>

<svelte:head><title>Studio · SILABS</title></svelte:head>

<div class="studio">
	<header class="studio-head">
		<a class="btn btn-ghost studio-btn" href="/">← Beranda</a>
		<div class="studio-title">
			<strong class="truncate">{studio?.name || 'Studio'}</strong>
			{#if editable}
				<span class="studio-badge" data-testid="save-state" data-unsaved={studio?.unsaved}>{studio?.busy === 'saving' ? 'Menyimpan…' : studio?.unsaved ? 'Belum disimpan' : studio?.stored ? 'Tersimpan' : 'Model baru'}</span>
			{:else if studio?.kind === 'viewer'}
				<span class="studio-badge">Hanya lihat</span>
			{/if}
		</div>
		<div class="studio-actions">
			<button class="btn btn-primary studio-btn" disabled={!editable || studio?.busy !== '' || studio?.recovering} onclick={() => controller?.save()}>Simpan</button>
			<button class="btn btn-ghost studio-btn" disabled={!ready} onclick={() => controller?.download()}>Unduh .bomc</button>
			<button class="btn btn-ghost studio-btn" disabled={!studio || studio.busy !== ''} onclick={() => fileInput.click()}>Buka .bomc</button>
			<button class="btn btn-ghost studio-btn" aria-pressed={showPlan} disabled={!editable} onclick={() => (showPlan = !showPlan)}>Denah</button>
			{#if briefId}<a class="btn btn-ghost studio-btn" href="/ringkasan?brief={briefId}">Ringkasan</a>{/if}
			<button class="btn btn-ghost studio-btn studio-toggle" aria-expanded={showPanel} onclick={() => (showPanel = !showPanel)}>Agent</button>
			<input bind:this={fileInput} type="file" accept=".bomc" class="sr-only-input" tabindex="-1" aria-label="Buka file .bomc" onchange={openFile} />
		</div>
	</header>

	{#if launch && briefId}
		<LaunchNotice {launch} {briefId} {silent} onRetry={() => startAgent(launch!.agent)} onClose={() => (launch = null)} />
	{/if}
	{#if studio?.error}<p class="studio-message studio-error" role="alert">{studio.error}</p>{/if}
	{#if studio?.notice}<p class="studio-message" role="status">{studio.notice}</p>{/if}

	<div class="studio-body">
		<main class="studio-stage">
			<div bind:this={host} class="studio-host" class:panning={studio?.tool === 'pan'} data-testid="viewport" data-phase={studio?.phase ?? 'starting'} data-revision={studio?.revision ?? ''}></div>
			{#if ready}
				<div class="studio-tools" role="toolbar" aria-label="Alat tampilan">
					<button aria-pressed={studio?.tool === 'orbit'} title="Seret kiri untuk memutar (O)" onclick={() => controller?.setTool('orbit')}><Rotate3d size={18} aria-hidden="true" />Putar</button>
					<button aria-pressed={studio?.tool === 'pan'} title="Seret kiri untuk menggeser (H). Menahan klik scroll mouse selalu menggeser." onclick={() => controller?.setTool('pan')}><Hand size={18} aria-hidden="true" />Geser</button>
					<button title="Tampilkan seluruh rumah" onclick={() => controller?.zoomExtents()}><Maximize size={18} aria-hidden="true" />Pas layar</button>
					<button aria-pressed={studio?.axes} title="Garis koordinat merah, hijau, dan biru" onclick={() => controller?.setAxes(!studio?.axes)}><Axis3d size={18} aria-hidden="true" />Garis</button>
				</div>
			{/if}
			{#if !briefId}
				<p class="studio-overlay"><span>Studio dibuka dari brief. <a class="underline" href="/">Mulai dari beranda</a>.</span></p>
			{:else if !studio || studio.phase === 'starting'}
				<p class="studio-overlay" role="status">Menyiapkan tampilan 3D…</p>
			{:else if editable && studio.modules.length === 0 && studio.revision === 0}
				<p class="studio-hint">Model masih kosong. Rumah akan muncul di sini saat agent mulai menggambar.{#if !launch}{' '}<a class="underline" href="/ringkasan?brief={briefId}">Mulai desain dari Ringkasan</a>{/if}</p>
			{/if}
			{#if showPlan && editable && studio}
				<FloorPlanPanel
					open={showPlan}
					modules={studio.modules}
					revision={studio.revision}
					requestPlan={(moduleId, cutHeight) => controller!.requestFloorPlan(moduleId, cutHeight)}
					onClose={() => (showPlan = false)}
				/>
			{/if}
		</main>
		<aside class="studio-side" class:open={showPanel} aria-label="Agent">
			<StudioPanel
				{connection}
				{agentName}
				{activity}
				{reached}
				paused={studio?.agent?.paused ?? false}
				onPause={(paused) => controller?.setPaused(paused)}
				onTakeOver={() => link?.connect()}
				onDenah={editable ? () => { showPlan = true; showPanel = false; } : null}
			/>
		</aside>
	</div>
</div>

<style>
	.studio {
		--color-surface: #fff;
		--color-surface-subtle: #f4f4ef;
		--color-border: #d9d9d2;
		--color-border-soft: #e6e6df;
		--color-text: var(--color-ink);
		--color-text-secondary: #4b5056;
		--color-text-muted: #6b6f76;
		--color-danger: var(--color-error);
		display: flex;
		flex-direction: column;
		height: 100vh;
		height: 100dvh;
		overflow: hidden;
	}
	.studio-head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 8px 12px; border-bottom: 1px solid var(--color-border-soft); background: #fff; }
	.studio-title { display: flex; min-width: 0; flex: 1 1 140px; align-items: center; gap: 8px; }
	.studio-badge { flex-shrink: 0; border-radius: 999px; background: var(--color-surface-subtle); padding: 2px 10px; font-size: 12px; color: var(--color-text-secondary); }
	.studio-badge[data-unsaved='true'] { background: #fff4e0; color: var(--color-warning); }
	.studio-actions { display: flex; flex-wrap: wrap; gap: 6px; }
	.studio-btn { min-height: 40px; padding: 0 .75rem; font-size: 14px; }
	.studio-btn:disabled { opacity: .45; cursor: not-allowed; }
	.studio-toggle { display: none; }
	.studio-message { padding: 6px 12px; font-size: 13px; border-bottom: 1px solid var(--color-border-soft); overflow-wrap: anywhere; }
	.studio-error { color: var(--color-error); background: #fdf1ef; }
	.studio-body { position: relative; display: flex; flex: 1; min-height: 0; }
	.studio-stage { position: relative; flex: 1; min-width: 0; }
	.studio-host { position: absolute; inset: 0; }
	.studio-host :global(.studio-surface) { position: absolute; inset: 0; }
	.studio-host :global(canvas) { display: block; touch-action: none; }
	.studio-host.panning :global(canvas) { cursor: grab; }
	.studio-host.panning :global(canvas:active) { cursor: grabbing; }
	.studio-tools { position: absolute; top: 8px; left: 8px; z-index: 10; display: flex; gap: 4px; border: 1px solid var(--color-border); border-radius: 10px; background: #fff; padding: 4px; }
	.studio-tools button { display: inline-flex; align-items: center; gap: 6px; min-height: 36px; border-radius: 7px; padding: 0 10px; font-size: 13px; font-weight: 600; color: var(--color-text-secondary); }
	.studio-tools button:hover { background: var(--color-surface-subtle); }
	.studio-tools button[aria-pressed='true'] { background: #e3efea; color: var(--color-accent); }
	.studio-overlay { position: absolute; inset: 0; display: grid; place-items: center; padding: 16px; text-align: center; color: var(--color-text-muted); }
	.studio-hint { position: absolute; left: 12px; bottom: 12px; max-width: min(360px, calc(100% - 24px)); border: 1px solid var(--color-border); border-radius: 8px; background: rgba(255, 255, 255, .92); padding: 8px 12px; font-size: 13px; pointer-events: none; }
	.studio-hint a { pointer-events: auto; color: var(--color-accent); }
	.studio-side { width: 300px; flex-shrink: 0; border-left: 1px solid var(--color-border-soft); background: var(--color-bg); min-height: 0; }

	@media (max-width: 899px) {
		.studio-toggle { display: inline-flex; }
		.studio-side { position: absolute; top: 0; right: 0; bottom: 0; z-index: 30; width: min(320px, 90%); box-shadow: 0 12px 32px rgba(29, 31, 36, .18); display: none; }
		.studio-side.open { display: block; }
	}

	@media (max-width: 599px) {
		.studio-tools button { min-height: 40px; padding: 0 8px; }
		.studio-actions { display: grid; width: 100%; grid-template-columns: repeat(3, minmax(0, 1fr)); }
		.studio-btn { min-height: 36px; padding: 0 .25rem; font-size: 13px; white-space: nowrap; }
		.studio-head .studio-btn:first-child { width: auto; padding: 0 .6rem; }
	}

	.studio :global(.mcp-error) { color: var(--color-danger); overflow-wrap: anywhere; }
	.studio :global(.denah-panel) { position: absolute; top: 8px; right: 8px; bottom: 8px; z-index: 22; display: flex; flex-direction: column; width: 40%; min-width: 280px; max-width: 560px; border: 1px solid var(--color-border); border-radius: 8px; background: var(--color-surface); box-shadow: 0 12px 32px rgba(29, 31, 36, .14); overflow: hidden; }
	.studio :global(.denah-head) { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 10px; border-bottom: 1px solid var(--color-border); background: var(--color-surface-subtle); font-size: 12px; }
	.studio :global(.denah-controls) { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
	.studio :global(.denah-controls select), .studio :global(.denah-controls input), .studio :global(.denah-controls button) { height: 32px; padding: 0 8px; border: 1px solid var(--color-border); border-radius: 6px; background: var(--color-surface); color: var(--color-text); font-size: 12px; }
	.studio :global(.denah-controls input[type='number']) { width: 68px; }
	.studio :global(.denah-controls button) { font-weight: 600; }
	.studio :global(.denah-controls button:disabled) { opacity: .45; cursor: not-allowed; }
	.studio :global(.denah-cut-label) { display: flex; align-items: center; gap: 4px; color: var(--color-text-secondary); }
	.studio :global(.denah-status) { margin: 0; padding: 6px 10px; border-bottom: 1px solid var(--color-border-soft); font-size: 12px; }
	.studio :global(.denah-canvas) { flex: 1; min-height: 0; display: grid; place-items: center; padding: 8px; background: #fff; overflow: hidden; }
	.studio :global(.denah-svg) { display: block; width: 100%; height: 100%; }
	.studio :global(.denah-empty) { padding: 16px; text-align: center; font-size: 12px; color: var(--color-text-muted); }
	.studio :global(.sr-only) { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
	@media (max-width: 899px) {
		.studio :global(.denah-panel) { left: 8px; width: auto; min-width: 0; max-width: none; }
	}
</style>
