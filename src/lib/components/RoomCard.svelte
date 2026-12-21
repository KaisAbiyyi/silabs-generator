<script lang="ts">
	import type { RoomDef, RoomDimensions, RoomEntry, Size } from '$lib/onboarding/program';
	let { def, entry, canInc, oncount, onsize, ondims, onatmo, onensuite, onindoor }: {
		def: RoomDef; entry: RoomEntry; canInc: boolean;
		oncount: (d: number) => void; onsize: (s: Size) => void; ondims: (d: RoomDimensions | null) => void;
		onatmo: (a: string[]) => void; onensuite: (v: boolean) => void; onindoor: (v: boolean) => void;
	} = $props();
	const sizes = $derived((['S', 'M', 'L'] as Size[]).filter((s) => def.sizes[s] !== undefined));
	const ATMO = ['terang', 'teduh', 'terbuka', 'tertutup', 'tenang'];
	let atmo = $state<string[]>([]);
	let isCustom = $derived(entry.dimensionsM !== undefined);
	let widthStr = $state('3');
	let depthStr = $state('3');
	$effect.pre(() => {
		atmo = [...entry.atmosphere];
		if (entry.dimensionsM) {
			widthStr = String(entry.dimensionsM.widthM);
			depthStr = String(entry.dimensionsM.depthM);
		}
	});
	const dimsError = $derived.by(() => {
		if (!isCustom) return '';
		const w = Number(widthStr), d = Number(depthStr);
		if (!Number.isFinite(w) || !Number.isFinite(d) || w < 1 || w > 12 || d < 1 || d > 12) {
			return 'Lebar dan panjang harus 1,0–12,0 m.';
		}
		return '';
	});
	function toggleCustom(checked: boolean) {
		if (!checked) { ondims(null); return; }
		const w = 3;
		const d = Math.max(1, Math.min(12, Math.round((entry.areaM2 / w) * 10) / 10));
		widthStr = String(w);
		depthStr = String(d);
		ondims({ widthM: w, depthM: d });
	}
	function onDimInput() {
		const w = Number(widthStr), d = Number(depthStr);
		if (!Number.isFinite(w) || !Number.isFinite(d) || w < 1 || w > 12 || d < 1 || d > 12) return;
		ondims({ widthM: Math.round(w * 10) / 10, depthM: Math.round(d * 10) / 10 });
	}
	const fmt = (v: number) => v.toLocaleString('id-ID');
</script>

<article class="card space-y-3 p-4 {entry.count > 0 ? '' : 'opacity-80'}" aria-label={def.label} data-room={def.id}>
	<div class="flex items-start justify-between gap-2">
		<div>
			<h3 class="font-semibold">{def.label}</h3>
			<p class="text-xs text-[#4b5058]">
				{#if entry.count > 0}
					{entry.dimensionsM ? `${fmt(entry.dimensionsM.widthM)} × ${fmt(entry.dimensionsM.depthM)} m (${fmt(entry.areaM2)} m²)` : `${fmt(entry.areaM2)} m²`} × {entry.count}
				{:else}
					belum dipilih
				{/if}{entry.indoor ? '' : ' · luar ruang (memakai luas lahan)'}{entry.source.startsWith('signal:') || entry.source === 'suggested' ? ' · usulan' : ''}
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
					<label class="choice relative flex flex-1 flex-col items-center px-2 py-1 text-sm {isCustom ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}">
						<input class="sr-only-input" type="radio" name="size-{def.id}" value={s} checked={entry.size === s} disabled={isCustom} onchange={() => onsize(s)} aria-label="{def.label} ukuran {s}" />
						<span class="font-semibold">{s}</span><span class="text-xs">{fmt(def.sizes[s]!)} m²</span>
					</label>
				{/each}
			</div>
			{#if !isCustom}
				<p class="text-xs text-[#4b5058]">Ukuran <em>usulan</em>, perlu validasi arsitek.{def.note ? ` ${def.note}.` : ''}</p>
			{/if}
		{/if}
		<label class="tap flex cursor-pointer items-center gap-2 text-sm">
			<input type="checkbox" class="h-5 w-5" checked={isCustom} onchange={(e) => toggleCustom((e.currentTarget as HTMLInputElement).checked)} />
			Ukuran pasti
		</label>
		{#if isCustom}
			<div class="grid grid-cols-2 gap-2">
				<label class="space-y-1 text-xs">
					<span>Lebar (m)</span>
					<input class="tap w-full rounded-[12px] border border-[#cfcfc6] px-2 text-sm" type="number" min="1" max="12" step="0.1"
						bind:value={widthStr} oninput={onDimInput} aria-label="Lebar {def.label} (m)" />
				</label>
				<label class="space-y-1 text-xs">
					<span>Panjang (m)</span>
					<input class="tap w-full rounded-[12px] border border-[#cfcfc6] px-2 text-sm" type="number" min="1" max="12" step="0.1"
						bind:value={depthStr} oninput={onDimInput} aria-label="Panjang {def.label} (m)" />
				</label>
			</div>
			{#if dimsError}<p class="text-xs text-[var(--color-error)]" role="alert">{dimsError}</p>{/if}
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
