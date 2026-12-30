<script lang="ts">
	// Antigravity's own settings apply to the whole computer, so SILABS only writes there when asked.
	import { page } from '$app/state';
	import { linkAntigravity } from './agent';

	let phase = $state<'idle' | 'busy' | 'done'>('idle');
	let error = $state('');

	async function link() {
		phase = 'busy';
		error = '';
		try { await linkAntigravity(page.data.agentToken); phase = 'done'; }
		catch (cause) { error = cause instanceof Error ? cause.message : String(cause); phase = 'idle'; }
	}
</script>

<div class="space-y-2">
	<button class="btn btn-ghost" type="button" disabled={phase === 'busy'} onclick={link}>{phase === 'busy' ? 'Memasang…' : 'Pasang sambungan cadangan'}</button>
	<p class="text-xs text-[#4b5058]">Menambah server <code>silabs</code> ke pengaturan Antigravity di komputer ini, jadi ikut muncul di proyek lain. Hapus dengan <code>agy mcp remove silabs</code>.</p>
	{#if phase === 'done'}<p class="text-sm text-[var(--color-accent)]" role="status">Terpasang. Tutup terminal Antigravity yang lama sebelum membukanya lagi.</p>{/if}
	{#if error}<p class="text-sm text-[var(--color-error)]" role="alert">{error}</p>{/if}
</div>
