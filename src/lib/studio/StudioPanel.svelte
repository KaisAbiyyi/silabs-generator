<script lang="ts">
	// What SILABS can know about the agent: the tab's connection and the tools it called.
	// It does not see, and must not claim to show, the agent's chat.
	import { outcomeLabel, toolLabel } from './labels';
	import type { Connection, StudioActivity } from './types';

	let {
		connection,
		paused,
		activity,
		agentName,
		onPause,
		onTakeOver,
		onDenah = null
	}: {
		connection: Connection;
		paused: boolean;
		activity: readonly StudioActivity[];
		agentName: string;
		onPause: (paused: boolean) => void;
		onTakeOver: () => void;
		/** Opens the floor plan next to the model; null while there is nothing to show. */
		onDenah?: (() => void) | null;
	} = $props();

	const TEXT: Record<Connection, string> = {
		connecting: 'Menyambungkan…',
		connected: 'Tersambung. Agent bisa bekerja di tab ini.',
		superseded: 'Tab lain sedang dipakai agent.',
		offline: 'Terputus dari SILABS. Mencoba lagi…'
	};
	const clock = (at: number) => new Date(at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
</script>

<div class="flex h-full min-h-0 flex-col gap-3 p-3">
	<h2 class="font-semibold">{agentName}</h2>
	<p class="flex items-start gap-2 text-sm" role="status" data-testid="connection" data-state={connection}>
		<span class="mt-1.5 h-2 w-2 shrink-0 rounded-full {connection === 'connected' ? 'bg-[var(--color-accent)]' : 'bg-[var(--color-warning)]'}"></span>
		{TEXT[connection]}
	</p>
	{#if connection === 'superseded'}
		<button class="btn btn-primary" onclick={onTakeOver}>Pakai tab ini</button>
	{/if}
	<button class="btn btn-ghost" aria-pressed={paused} onclick={() => onPause(!paused)}>
		{paused ? 'Lanjutkan agent' : 'Jeda agent'}
	</button>
	{#if paused}
		<p class="text-sm text-[var(--color-warning)]">Agent masih boleh membaca, tetapi tidak bisa mengubah model.</p>
	{/if}
	{#if onDenah}
		<button class="btn btn-ghost" onclick={onDenah}>Lihat Denah</button>
	{/if}
	<h3 class="text-sm font-semibold">Aktivitas agent</h3>
	{#if activity.length === 0}
		<p class="text-sm text-[#6b6f76]">Belum ada. Percakapan agent ada di jendela terminalnya; di sini hanya alat yang dipakainya.</p>
	{:else}
		<ol class="min-h-0 flex-1 space-y-1 overflow-y-auto text-sm" data-testid="activity">
			{#each activity as item (item.key)}
				<li class="rounded-lg border border-[#e6e6df] bg-white px-2 py-1">
					<span class="font-medium">{toolLabel(item.tool)}</span>
					<span class="block text-xs {item.outcome === 'ok' ? 'text-[#6b6f76]' : 'text-[var(--color-warning)]'}">{clock(item.at)} · {outcomeLabel(item.outcome, item.code)}</span>
				</li>
			{/each}
		</ol>
	{/if}
</div>
