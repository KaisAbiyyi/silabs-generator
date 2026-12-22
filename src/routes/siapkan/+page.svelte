<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { getAgentStatus, launchAgent, prepareAgent, AgentRequestError, type AgentStatus } from '$lib/client/agent';
	import AgentFallback from '$lib/client/AgentFallback.svelte';
	import AgentLaunched from '$lib/client/AgentLaunched.svelte';
	import { briefIdFromUrl } from '$lib/client/draft.svelte';

	const briefId = $derived(page.url.searchParams.get('next') === 'launch' ? briefIdFromUrl(page.url) : null);
	let status = $state<AgentStatus | null>(null);
	let busy = $state(false);
	let launched = $state(false);
	let error = $state('');

	onMount(() => { void refresh(); });

	async function refresh(fresh = false) {
		busy = true;
		error = '';
		try { status = await getAgentStatus(page.data.agentToken, fresh); }
		catch (e) { error = String(e); }
		finally { busy = false; }
	}

	async function prepare(action: 'login' | 'start-editor') {
		busy = true;
		error = '';
		try { await prepareAgent(page.data.agentToken, action); }
		catch (e) { error = String(e); }
		finally { busy = false; }
	}

	async function launch() {
		if (!briefId) return;
		busy = true;
		error = '';
		try {
			await launchAgent(page.data.agentToken, briefId);
			launched = true;
		} catch (e) {
			if (e instanceof AgentRequestError && e.status === 412) await refresh(true);
			else error = String(e);
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>Siapkan · SILABS</title></svelte:head>

<section class="mx-auto max-w-[640px] space-y-6">
	<h1 class="text-2xl font-bold">Siapkan Claude Code dan Editor</h1>

	{#if launched}
		<AgentLaunched />
	{:else if status}
		<ul class="card space-y-4 p-5">
			<li>
				<h2 class="font-semibold">Claude Code</h2>
				{#if status.claude.ok}
					<p>{status.claude.version}</p>
				{:else}
					<p class="text-[var(--color-error)]">Pasang Claude Code (lihat <a class="underline" href="https://claude.com/claude-code">claude.com/claude-code</a>), lalu tekan Periksa lagi</p>
				{/if}
			</li>
			<li>
				<h2 class="font-semibold">Login Claude Code</h2>
				{#if status.login === 'ok'}
					<p>Sudah login</p>
				{:else if status.login === 'unknown'}
					<p class="text-[var(--color-warning)]">Belum bisa dicek, akan diminta login saat mulai</p>
				{:else}
					<p class="text-[var(--color-error)]">Belum login</p>
					<button class="btn btn-ghost" type="button" disabled={busy || !status.claude.ok} onclick={() => prepare('login')}>Login</button>
				{/if}
			</li>
			<li>
				<h2 class="font-semibold">Editor Sibambo</h2>
				{#if status.stack}
					<p>Editor dan relay menyala</p>
				{:else}
					<p class="text-[var(--color-error)]">Editor atau relay belum menyala</p>
					<button class="btn btn-ghost" type="button" disabled={busy} onclick={() => prepare('start-editor')}>Nyalakan Editor</button>
				{/if}
			</li>
			<li>
				<h2 class="font-semibold">Sambungan brief ke Editor</h2>
				{#if status.linked}
					<p>Brief terhubung</p>
				{:else if status.stack}
					<p class="text-[var(--color-error)]">Matikan lalu nyalakan lagi launcher Editor agar Sibambo terhubung</p>
				{:else}
					<p>Menunggu Editor menyala</p>
				{/if}
			</li>
		</ul>
	{:else if busy}
		<p role="status">Memeriksa kesiapan…</p>
	{/if}

	{#if error}<p role="alert" class="text-[var(--color-error)]">{error}</p>{/if}
	{#if !launched}
		<div class="flex flex-wrap gap-2">
			<button class="btn btn-ghost" type="button" disabled={busy} onclick={() => refresh(true)}>Periksa lagi</button>
			{#if status?.ready && briefId}
				<button class="btn btn-primary" type="button" disabled={busy} onclick={launch}>Mulai desain sekarang</button>
			{/if}
		</div>
	{/if}
	{#if briefId}<AgentFallback />{/if}
	<a class="text-sm underline" href="/">Kembali ke beranda</a>
</section>
