<script lang="ts">
	import type { Option } from '$lib/onboarding/questions';
	import Stepper from './Stepper.svelte';
	let { options, value = $bindable({}), total = 10 }: { options: Option[]; value: Record<string, number>; total?: number } = $props();
	const used = $derived(options.reduce((s, o) => s + (value[o.id] ?? 0), 0));
</script>

<div class="space-y-2">
	<p class="font-medium" aria-live="polite">Sisa koin: {total - used} dari {total}</p>
	<div class="card divide-y divide-[#eee] px-3">
		{#each options as o (o.id)}
			<Stepper label={o.label} bind:value={value[o.id]} min={0} max={(value[o.id] ?? 0) + (total - used)} />
		{/each}
	</div>
</div>
