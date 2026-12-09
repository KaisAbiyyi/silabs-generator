<script lang="ts">
	import type { RoomDef, RoomEntry, Size } from '$lib/onboarding/program';
	let { def, entry, canInc, oncount, onsize, onatmo, onensuite, onindoor }: {
		def: RoomDef; entry: RoomEntry; canInc: boolean;
		oncount: (d: number) => void; onsize: (s: Size) => void; onatmo: (a: string[]) => void;
		onensuite: (v: boolean) => void; onindoor: (v: boolean) => void;
	} = $props();
	const sizes = $derived((['S', 'M', 'L'] as Size[]).filter((s) => def.sizes[s] !== undefined));
	const ATMO = ['terang', 'teduh', 'terbuka', 'tertutup', 'tenang'];
	let atmo = $state<string[]>([]);
	$effect.pre(() => { atmo = [...entry.atmosphere]; });
	const fmt = (v: number) => v.toLocaleString('id-ID');
</script>

<article class="card space-y-3 p-4 {entry.count > 0 ? '' : 'opacity-80'}" aria-label={def.label} data-room={def.id}>
	<div class="flex items-start justify-between gap-2">
		<div>
			<h3 class="font-semibold">{def.label}</h3>
			<p class="text-xs text-[#4b5058]">
				{entry.count > 0 ? `${fmt(entry.areaM2)} m² × ${entry.count}` : 'belum dipilih'}{entry.indoor ? '' : ' · luar ruang (memakai luas lahan)'}{entry.source.startsWith('signal:') || entry.source === 'suggested' ? ' · usulan' : ''}
			</p>
		</div>
		<div class="flex items-center gap-2" role="group" aria-label="Jumlah {def.label}">
			<button type="button" class="tap card text-xl" aria-label="Kurangi {def.label}" disabled={entry.count <= 0} onclick={() => oncount(-1)}>−</button>
			<output class="w-6 text-center font-semibold" aria-live="polite">{entry.count}</output>
			<button type="button" class="tap card text-xl" aria-label="Tambah {def.label}" disabled={!canInc} onclick={() => oncount(1)}>+</button>
		</div>
	</div>
	{#if !canInc && (def.kind === 'bedroom' || def.kind === 'bath') && entry.count > 0}<p class="text-xs text-[var(--color-warning)]">maksimal untuk versi ini</p>{/if}
	{#if entry.count > 0}
		{#if sizes.length > 1}
			<div role="radiogroup" aria-label="Ukuran {def.label}" class="flex gap-2">
				{#each sizes as s}
					<label class="choice relative flex flex-1 cursor-pointer flex-col items-center px-2 py-1 text-sm">
						<input class="sr-only-input" type="radio" name="size-{def.id}" value={s} checked={entry.size === s} onchange={() => onsize(s)} aria-label="{def.label} ukuran {s}" />
						<span class="font-semibold">{s}</span><span class="text-xs">{fmt(def.sizes[s]!)} m²</span>
					</label>
				{/each}
			</div>
			<p class="text-xs text-[#4b5058]">Ukuran <em>usulan</em>, perlu validasi arsitek.{def.note ? ` ${def.note}.` : ''}</p>
		{/if}
		{#if def.id === 'kt-utama'}
			<label class="tap flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" class="h-5 w-5" checked={entry.ensuite === true} onchange={(e) => onensuite((e.currentTarget as HTMLInputElement).checked)} /> Kamar mandi dalam</label>
		{/if}
		{#if def.indoorToggle}
			<div role="radiogroup" aria-label="Letak {def.label}" class="flex gap-2 text-sm">
				<label class="choice relative flex-1 cursor-pointer px-3 py-2"><input class="sr-only-input" type="radio" name="indoor-{def.id}" checked={entry.indoor} onchange={() => onindoor(true)} /> di dalam</label>
				<label class="choice relative flex-1 cursor-pointer px-3 py-2"><input class="sr-only-input" type="radio" name="indoor-{def.id}" checked={!entry.indoor} onchange={() => onindoor(false)} /> di luar</label>
			</div>
		{/if}
		<details class="text-sm">
			<summary class="tap inline-flex cursor-pointer items-center text-[var(--color-accent)]">Suasana ruang (opsional)</summary>
			<div class="mt-2 flex flex-wrap gap-2" role="group" aria-label="Suasana {def.label}">
				{#each ATMO as a}
					<label class="choice relative inline-flex cursor-pointer items-center px-3">
						<input class="sr-only-input" type="checkbox" value={a} bind:group={atmo} onchange={() => onatmo([...atmo])} />{a}
					</label>
				{/each}
			</div>
		</details>
	{/if}
</article>
