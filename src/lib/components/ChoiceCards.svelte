<script lang="ts">
	import type { Option } from '$lib/onboarding/questions';
	let { options, value = $bindable(), name, labelledby, columns = 2 }:
		{ options: Option[]; value: string | null | undefined; name: string; labelledby?: string; columns?: 1 | 2 | 3 } = $props();
</script>

<div role="radiogroup" aria-labelledby={labelledby} class="grid grid-cols-1 gap-3 {columns === 1 ? '' : columns === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}">
	{#each options as o (o.id)}
		<label class="choice relative flex cursor-pointer items-center gap-3 p-3">
			<input class="sr-only-input" type="radio" {name} value={o.id} bind:group={value} />
			<span class="inline-block h-4 w-4 shrink-0 rounded-full border-2 border-[var(--color-accent)] {value === o.id ? 'bg-[var(--color-accent)]' : ''}"></span>
			<span>{o.label}</span>
		</label>
	{/each}
</div>
