<script lang="ts">
	let { value = $bindable(), ends, name, labelledby }:
		{ value: number | null | undefined; ends: [string, string]; name: string; labelledby?: string } = $props();
</script>

<div class="space-y-2">
	<div role="radiogroup" aria-labelledby={labelledby} class="grid grid-cols-5 gap-2">
		{#each [1, 2, 3, 4, 5] as n}
			<label class="choice relative flex cursor-pointer flex-col items-center justify-center py-3">
				<input class="sr-only-input" type="radio" {name} value={n} bind:group={value} aria-label="{n} dari 5" />
				<span class="text-lg font-semibold">{n}</span>
			</label>
		{/each}
	</div>
	<div class="flex justify-between text-sm text-[#4b5058]"><span>← {ends[0]}</span><span>{ends[1]} →</span></div>
</div>
