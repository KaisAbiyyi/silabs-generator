<script lang="ts">
	import type { Budget } from '$lib/onboarding/program';
	let { budget, persons }: { budget: Budget; persons: number | null } = $props();
	const fmt = (v: number) => v.toLocaleString('id-ID');
	const cap = $derived(budget.maxFloorAreaM2 ?? Math.max(budget.totalM2, 1));
	const pctInterior = $derived(Math.min(100, (budget.interiorM2 / Math.max(cap, budget.totalM2)) * 100));
	const pctCirc = $derived(Math.min(100 - pctInterior, (budget.circulationM2 / Math.max(cap, budget.totalM2)) * 100));
</script>

<div class="sticky bottom-0 z-10 border-t border-[#d9d9d2] bg-white/95 p-3 backdrop-blur" aria-label="Anggaran luas" role="region">
	<div class="mx-auto max-w-[960px] space-y-2">
		<div class="relative h-4 w-full overflow-hidden rounded-full bg-[#ecebe5]">
			<div class="absolute inset-y-0 left-0 bg-[var(--color-accent)]" style="width: {pctInterior}%"></div>
			<div class="absolute inset-y-0 bg-[#8fb8ab]" style="left: {pctInterior}%; width: {pctCirc}%"></div>
		</div>
		<div class="flex flex-wrap gap-x-4 gap-y-1 text-sm" data-testid="budget-numbers">
			<span>Ruang dalam <strong>{fmt(budget.interiorM2)} m²</strong></span>
			<span>Sirkulasi 20% <em class="text-[var(--color-warning)]">asumsi</em> <strong>{fmt(budget.circulationM2)} m²</strong></span>
			<span>Total <strong>{fmt(budget.totalM2)} m²</strong></span>
			{#if budget.status === 'unchecked'}
				<span class="text-[#4b5058]">Batas: belum diketahui</span>
			{:else}
				<span>Batas <strong>{fmt(budget.maxFloorAreaM2!)} m²</strong>{#if budget.dependsOnAssumption} <em class="text-[var(--color-warning)]">asumsi</em>{/if}</span>
				{#if budget.status === 'over'}
					<span class="font-semibold text-[var(--color-error)]">Kelebihan {fmt(budget.overshootM2!)} m²</span>
				{:else}
					<span class="text-[var(--color-accent)]">Sisa {fmt(Math.max(0, budget.maxFloorAreaM2! - budget.totalM2))} m²</span>
				{/if}
			{/if}
			{#if persons}<span>{fmt(Math.round((budget.totalM2 / persons) * 10) / 10)} m²/orang</span>{/if}
		</div>
	</div>
</div>
