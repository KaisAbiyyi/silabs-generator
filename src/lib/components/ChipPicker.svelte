<script lang="ts">
	import type { Option } from '$lib/onboarding/questions';
	let { options, value = $bindable([]), max, labelledby }:
		{ options: Option[]; value: string[]; max?: number; labelledby?: string } = $props();
	const full = $derived(max !== undefined && value.length >= max);
</script>

<div role="group" aria-labelledby={labelledby} class="space-y-2">
	{#if max}<p class="text-sm text-[#4b5058]">Pilih maksimal {max} ({value.length}/{max}).</p>{/if}
	<div class="flex flex-wrap gap-2">
		{#each options as o (o.id)}
			{@const checked = value.includes(o.id)}
			<label class="choice relative inline-flex cursor-pointer items-center px-4 {full && !checked ? 'opacity-50' : ''}">
				<input class="sr-only-input" type="checkbox" value={o.id} bind:group={value} disabled={full && !checked} />
				<span>{o.label}</span>
			</label>
		{/each}
	</div>
</div>
