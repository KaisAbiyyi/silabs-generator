<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import { AGENT_IDS, AGENT_INSTALL_URLS, AGENT_LABELS, DEFAULT_AGENT, isAgentId, type AgentId } from '$lib/agents';
	import { getAgentStatus, loginAgent, type AgentStatus } from '$lib/client/agent';
	import AgentFallback from '$lib/client/AgentFallback.svelte';
	import LinkAntigravity from '$lib/client/LinkAntigravity.svelte';
	import { briefIdFromUrl } from '$lib/client/draft.svelte';

	const briefId = $derived(page.url.searchParams.get('next') === 'launch' ? briefIdFromUrl(page.url) : null);
	const agent = $derived.by(() => {
		const value = page.url.searchParams.get('agent');
		return isAgentId(value) ? value : DEFAULT_AGENT;
	});
	const label = $derived(AGENT_LABELS[agent]);
	const installUrl = $derived(AGENT_INSTALL_URLS[agent]);
	let status = $state<AgentStatus | null>(null);
	let checking = $state(false);
	let acting = $state(false);
	let error = $state('');
	const busy = $derived(checking || acting);
	// Only the newest status request may write, so a slow answer for the other agent is dropped.
	let latest = 0;

	$effect(() => {
		agent;
		untrack(() => {
			status = null;
			void refresh();
		});
	});

	async function refresh(fresh = false) {
		const ticket = ++latest;
		checking = true;
		error = '';
		try {
			const result = await getAgentStatus(page.data.agentToken, agent, fresh);
			if (ticket === latest) status = result;
		}
		catch (e) { if (ticket === latest) error = String(e); }
		finally { if (ticket === latest) checking = false; }
	}

	function select(id: AgentId) {
		const url = new URL(page.url);
		url.searchParams.set('agent', id);
		void goto(url, { replaceState: true, keepFocus: true, noScroll: true });
	}

	async function login() {
		acting = true;
		error = '';
		try { await loginAgent(page.data.agentToken, agent); }
		catch (e) { error = String(e); }
		finally { acting = false; }
	}
</script>

<svelte:head><title>Siapkan · SILABS</title></svelte:head>

<section class="mx-auto max-w-[640px] space-y-6">
	<h1 class="text-2xl font-bold">Siapkan {label}</h1>

	<fieldset class="flex flex-wrap gap-2" disabled={acting}>
		<legend class="mb-2 text-sm font-medium">Agent desain</legend>
		{#each AGENT_IDS as id}
			<label class="choice tap flex cursor-pointer items-center px-4 py-1 text-sm">
				<input class="sr-only-input" type="radio" name="agent" value={id} checked={agent === id} onchange={() => select(id)} />
				{AGENT_LABELS[id]}
			</label>
		{/each}
	</fieldset>

	{#if status && status.agent === agent}
		<ul class="card space-y-4 p-5">
			<li>
				<h2 class="font-semibold">{label}</h2>
				{#if status.cli.ok}
					<p>{status.cli.version}</p>
				{:else}
					<p class="text-[var(--color-error)]">Pasang {label} (lihat <a class="underline" href={installUrl}>{installUrl.replace('https://', '')}</a>), lalu tekan Periksa lagi</p>
				{/if}
			</li>
			<li>
				<h2 class="font-semibold">Login {label}</h2>
				{#if status.login === 'ok'}
					<p>Sudah login</p>
				{:else if status.login === 'unknown'}
					<p class="text-[var(--color-warning)]">Belum bisa dicek, akan diminta login saat mulai</p>
				{:else}
					<p class="text-[var(--color-error)]">Belum login</p>
					<button class="btn btn-ghost" type="button" disabled={busy || !status.cli.ok} onclick={login}>Login</button>
				{/if}
			</li>
			<li>
				<h2 class="font-semibold">Sambungan ke Studio</h2>
				{#if status.linked}
					<p>Sudah disiapkan otomatis</p>
				{:else}
					<p class="text-[var(--color-error)]">Pengaturan agent di folder playground tidak bisa ditulis. Periksa file .mcp.json atau .agents/mcp_config.json di sana, lalu tekan Periksa lagi.</p>
				{/if}
				{#if agent === 'antigravity' && status.cli.ok}
					<details class="mt-2">
						<summary class="cursor-pointer py-2 text-sm font-medium text-[var(--color-accent)]">Antigravity bilang server silabs tidak ditemukan?</summary>
						<LinkAntigravity />
					</details>
				{/if}
			</li>
		</ul>
	{:else if busy}
		<p role="status">Memeriksa kesiapan…</p>
	{/if}

	{#if error}<p role="alert" class="text-[var(--color-error)]">{error}</p>{/if}
	<div class="flex flex-wrap gap-2">
		<button class="btn btn-ghost" type="button" disabled={busy} onclick={() => refresh(true)}>Periksa lagi</button>
		{#if status?.ready && status.agent === agent && briefId}
			<a class="btn btn-primary" href="/studio?brief={briefId}&launch={agent}">Mulai desain sekarang</a>
		{/if}
	</div>
	{#if briefId}<AgentFallback />{/if}
	<a class="text-sm underline" href="/">Kembali ke beranda</a>
</section>
