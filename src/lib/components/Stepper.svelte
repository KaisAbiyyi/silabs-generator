<script lang="ts">
	let { label, value = $bindable(), min = 0, max = 6, maxNote = '' }:
		{ label: string; value: number; min?: number; max?: number; maxNote?: string } = $props();
</script>

<div class="flex items-center justify-between gap-3 py-1">
	<span id="lbl-{label}">{label}</span>
	<div class="flex items-center gap-2" role="group" aria-labelledby="lbl-{label}">
		<button type="button" class="tap card text-xl" aria-label="Kurangi {label}" disabled={value <= min} onclick={() => (value = Math.max(min, value - 1))}>−</button>
		<output class="w-8 text-center text-lg font-semibold" aria-live="polite">{value}</output>
		<button type="button" class="tap card text-xl" aria-label="Tambah {label}" disabled={value >= max} onclick={() => (value = Math.min(max, value + 1))}>+</button>
	</div>
</div>
{#if maxNote && value >= max}<p class="text-right text-xs text-[var(--color-warning)]">{maxNote}</p>{/if}
