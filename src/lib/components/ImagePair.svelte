<script lang="ts">
	import type { Option } from '$lib/onboarding/questions';
	let { pairId, a, b, value = $bindable() }: { pairId: string; a: Option; b: Option; value: string | undefined } = $props();
</script>

<div role="radiogroup" aria-label="Pasangan {pairId.replace('pair', '')}" class="grid grid-cols-2 gap-3">
	{#each [a, b] as o, i (o.id)}
		<label class="choice relative flex cursor-pointer flex-col overflow-hidden">
			<input class="sr-only-input" type="radio" name={pairId} value={o.id} bind:group={value} aria-label={o.label} />
			<img src="/pairs/{pairId}-{i === 0 ? 'a' : 'b'}.svg" alt="" width="400" height="300" class="block h-auto w-full" />
			<span class="p-2 text-center font-medium">{o.label}</span>
		</label>
	{/each}
</div>
