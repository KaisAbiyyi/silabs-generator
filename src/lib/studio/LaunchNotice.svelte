<script lang="ts">
	// What happened when Studio started the design agent (plan D11).
	import { AGENT_LABELS } from '$lib/agents';
	import AgentFallback from '$lib/client/AgentFallback.svelte';
	import type { LaunchState } from './types';

	let { launch, briefId, onRetry, onClose }: { launch: LaunchState; briefId: string; onRetry: () => void; onClose: () => void } = $props();
	const label = $derived(AGENT_LABELS[launch.agent]);
</script>

<div class="notice" data-testid="launch-notice" data-phase={launch.phase} role="status">
	{#if launch.phase === 'starting'}
		<p>Membuka {label}…</p>
	{:else if launch.phase === 'started'}
		<p>{label} dibuka di jendela terminal baru. Rumah muncul di sini saat ia menggambar. Kalau terminal bertanya, percayai folder itu dan izinkan server <code>silabs</code>.</p>
		<button type="button" onclick={onClose}>Tutup</button>
	{:else if launch.phase === 'not-ready'}
		<p>{label} belum siap dibuka.</p>
		<a href="/siapkan?next=launch&agent={launch.agent}&brief={briefId}">Siapkan {label}</a>
	{:else}
		<p class="text-[var(--color-error)]">{label} tidak bisa dibuka: {launch.message}</p>
		<button type="button" onclick={onRetry}>Coba lagi</button>
		<button type="button" onclick={onClose}>Tutup</button>
		{#if launch.phase === 'unsupported'}<div class="manual"><AgentFallback /></div>{/if}
	{/if}
</div>

<style>
	.notice { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; padding: 6px 12px; font-size: 13px; border-bottom: 1px solid var(--color-border-soft); background: #eef5f2; max-height: 40vh; overflow-y: auto; }
	a, button { font-weight: 600; text-decoration: underline; color: var(--color-accent); }
	.manual { flex-basis: 100%; }
</style>
