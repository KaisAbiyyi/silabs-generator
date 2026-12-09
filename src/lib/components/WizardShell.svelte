<script lang="ts">
	import type { Snippet } from 'svelte';
	import WhyAsk from './WhyAsk.svelte';
	import SkipLink from './SkipLink.svelte';

	let {
		stageLabel, title, why, progress, sensitive = false, nextDisabled = false, nextLabel = 'Lanjut',
		onback, onskip, onnext, children
	}: {
		stageLabel: string; title: string; why?: string; progress: number; sensitive?: boolean;
		nextDisabled?: boolean; nextLabel?: string; onback: () => void; onskip?: () => void; onnext: () => void; children: Snippet;
	} = $props();
	const pct = $derived(Math.round(Math.max(0, Math.min(1, progress)) * 100));
</script>

<section class="mx-auto max-w-[640px] space-y-5">
	<div class="space-y-2">
		<p class="text-sm font-medium text-[var(--color-accent)]">{stageLabel}</p>
		<div class="h-2 w-full overflow-hidden rounded-full bg-[#e6e6df]" role="progressbar" aria-label="Kemajuan" aria-valuemin="0" aria-valuemax="100" aria-valuenow={pct}>
			<div class="h-full bg-[var(--color-accent)] transition-all" style="width: {pct}%"></div>
		</div>
	</div>
	<div class="space-y-1">
		<h1 class="text-2xl font-bold" id="question-title">{title}</h1>
		{#if sensitive}<p class="text-sm text-[var(--color-warning)]">Pertanyaan sensitif — selalu boleh dilewati.</p>{/if}
		{#if why}<WhyAsk text={why} />{/if}
	</div>
	<div>{@render children()}</div>
	<div class="flex flex-wrap items-center justify-between gap-2 border-t border-[#e6e6df] pt-4">
		<button type="button" class="btn btn-ghost" onclick={onback}>Kembali</button>
		<div class="flex items-center gap-2">
			{#if onskip}<SkipLink {onskip} />{/if}
			<button type="button" class="btn btn-primary" disabled={nextDisabled} onclick={onnext}>{nextLabel}</button>
		</div>
	</div>
</section>
