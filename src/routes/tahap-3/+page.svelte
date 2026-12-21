<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import BudgetBar from '$lib/components/BudgetBar.svelte';
	import RoomCard from '$lib/components/RoomCard.svelte';
	import AdjacencyCard from '$lib/components/AdjacencyCard.svelte';
	import WhyAsk from '$lib/components/WhyAsk.svelte';
	import {
		CATALOGUE, MAX_ADJACENCY_CARDS, MAX_BATHS, bathsTotal, bedroomRange, buildProgram, canIncrement, computeBudget, def,
		hardConstraintsFor, householdOf, makeRoom, overshootMessage, persons as personsOf, prefillRooms, setDimensions, shrinkSuggestions,
		siteBudgetInput, suggestTwoFloors, triggeredRules, warningsFor, withStairs, type RoomDimensions, type RoomEntry, type Size
	} from '$lib/onboarding/program';
	import { signalOf, type OccupantProfile } from '$lib/onboarding/signals';
	import { STORY_HINTS, STORY_MAX, emptyStory, entryOf, upsertEntry, type OwnerStory } from '$lib/onboarding/story';
	import { applyOverrides } from '$lib/onboarding/personas';
	import { jakartaIso } from '$lib/onboarding/meta';
	import { api, briefIdFromUrl, loadDraft } from '$lib/client/draft.svelte';

	const briefId = $derived(briefIdFromUrl(page.url));
	let loaded = $state(false);
	let profile = $state<OccupantProfile | null>(null);
	let site = $state<any>(null);
	let floors = $state<1 | 2>(1);
	let rooms = $state<RoomEntry[]>([]);
	let confirmations = $state<Record<string, boolean>>({});
	let existingStory = $state<OwnerStory | null>(null);
	let programStory = $state('');
	let saving = $state(false);
	let error = $state('');

	const PICKABLE = CATALOGUE.filter((d) => d.pickable);

	function fullList(selected: RoomEntry[]): RoomEntry[] {
		return PICKABLE.map((d) => selected.find((r) => r.roomId === d.id) ?? makeRoom(d.id, 'S', 0, 'user'));
	}

	$effect(() => {
		const id = briefId;
		if (!id) { goto('/'); return; }
		(async () => {
			const r = await api<{ parts: Record<string, any> }>('GET', `/api/brief/${id}`);
			profile = r.parts.profile;
			site = r.parts.site;
			existingStory = (r.parts.story as OwnerStory | null) ?? null;
			programStory = entryOf(existingStory, 'program');
			const saved = r.parts.program;
			if (saved) {
				floors = saved.floors;
				rooms = fullList(saved.rooms.filter((x: RoomEntry) => x.roomId !== 'tangga'));
				confirmations = Object.fromEntries(saved.adjacency.map((a: any) => [a.ruleId, a.confirmed]));
			} else {
				const persona = loadDraft(id).persona;
				let base = prefillRooms(profile);
				if (persona) { base = applyOverrides(base, persona.program.overrides); floors = persona.program.floors; }
				rooms = fullList(base);
			}
			if (siteInput.maxFloorsAnswered === 1) floors = 1;
			loaded = true;
		})().catch((e) => (error = String(e)));
	});

	const siteInput = $derived(siteBudgetInput(site));
	const counted = $derived(rooms.filter((r) => r.count > 0));
	const withStair = $derived(withStairs(counted, floors));
	const budget = $derived(computeBudget(withStair, floors, siteInput));
	const priorities = $derived(signalOf(profile, 'priorities') as Record<string, number> | undefined);
	const suggestions = $derived(budget.status === 'over' ? shrinkSuggestions(withStair, priorities) : []);
	const twoFloors = $derived(floors === 1 && suggestTwoFloors(counted, siteInput));
	const warnings = $derived(warningsFor(withStair, budget, profile));
	const hc = $derived(hardConstraintsFor(profile));
	const rules = $derived(triggeredRules(profile, withStair));
	const h = $derived(householdOf(profile));
	const range = $derived(bedroomRange(h, signalOf(profile, 'needsGuestRoom') === true));
	const persons = $derived(personsOf(h));

	function update(id: string, patch: Partial<RoomEntry>) {
		rooms = rooms.map((r) => (r.roomId === id ? { ...r, ...patch, source: 'user' } : r));
	}
	function oncount(id: string, d: number) {
		const r = rooms.find((x) => x.roomId === id)!;
		if (d > 0 && !canIncrement(counted, id)) return;
		update(id, { count: Math.max(0, r.count + d) });
	}
	function onsize(id: string, s: Size) {
		update(id, { size: s, areaM2: def(id).sizes[s]! });
	}
	function ondims(id: string, d: RoomDimensions | null) {
		rooms = rooms.map((r) => (r.roomId === id ? setDimensions(r, d) : r));
	}
	function onensuite(v: boolean) {
		update('kt-utama', { ensuite: v });
		const bath = rooms.find((x) => x.roomId === 'kamar-mandi')!;
		if (v && bathsTotal(counted) < MAX_BATHS) update('kamar-mandi', { count: bath.count + 1 });
		if (!v && bath.count > 0) update('kamar-mandi', { count: bath.count - 1 });
	}

	async function onnext() {
		if (!briefId || budget.status === 'over') return;
		saving = true; error = '';
		try {
			const doc = buildProgram(briefId, floors, $state.snapshot(counted) as RoomEntry[], profile, siteInput, $state.snapshot(confirmations), jakartaIso());
			await api('PUT', `/api/brief/${briefId}/program`, doc);
			if (programStory.trim() !== '' || entryOf(existingStory, 'program') !== '') {
				const nextStory = upsertEntry(existingStory ?? emptyStory(briefId), 'program', programStory, jakartaIso());
				await api('PUT', `/api/brief/${briefId}/story`, nextStory);
				existingStory = nextStory;
			}
			await goto(`/ringkasan?brief=${briefId}`);
		} catch (e) { error = `Gagal menyimpan: ${e}`; } finally { saving = false; }
	}
	const fmt = (v: number) => v.toLocaleString('id-ID');
</script>

<svelte:head><title>Ruang Apa Saja? · SILABS</title></svelte:head>

{#if loaded}
	<section class="space-y-6 pb-4">
		<div class="mx-auto max-w-[640px] space-y-1">
			<p class="text-sm font-medium text-[var(--color-accent)]">Tahap 3 dari 3 · Ruang Apa Saja?</p>
			<h1 class="text-2xl font-bold">Ruang apa saja yang dibutuhkan?</h1>
			<WhyAsk text="Daftar ini sudah terisi dari ceritamu di tahap 1. Ukuran S/M/L adalah usulan; bar di bawah menunjukkan apakah semuanya muat di lahanmu." />
		</div>

		{#if budget.status === 'unchecked'}
			<p class="card border-[var(--color-warning)] p-3 text-[var(--color-warning)]" role="status">Lahan belum diketahui — anggaran luas tidak dicek.</p>
		{/if}

		<div class="space-y-2">
			<h2 class="font-semibold" id="floors-label">Jumlah lantai</h2>
			<div role="radiogroup" aria-labelledby="floors-label" class="grid max-w-[640px] grid-cols-2 gap-3">
				<label class="choice relative flex cursor-pointer items-center justify-center p-3"><input class="sr-only-input" type="radio" name="floors" value={1} bind:group={floors} /> 1 lantai</label>
				<label class="choice relative flex cursor-pointer items-center justify-center p-3 {siteInput.maxFloorsAnswered === 1 ? 'opacity-50' : ''}"><input class="sr-only-input" type="radio" name="floors" value={2} bind:group={floors} disabled={siteInput.maxFloorsAnswered === 1} /> 2 lantai</label>
			</div>
			{#if floors === 2}<p class="text-xs text-[#4b5058]">Tangga ditambahkan otomatis: 6 m² (<em>asumsi</em>).</p>{/if}
		</div>

		{#if budget.status === 'over'}
			<div class="card space-y-2 border-[var(--color-error)] p-4" role="alert">
				<p class="font-semibold text-[var(--color-error)]">{overshootMessage(budget)}</p>
				<p class="text-sm">Program ruang belum muat di lahan. Coba:</p>
				<ul class="list-disc pl-5 text-sm">
					{#each suggestions as s}<li>{s.text}</li>{/each}
				</ul>
				{#if twoFloors}<button type="button" class="btn btn-ghost" onclick={() => (floors = 2)}>Coba 2 lantai</button>{/if}
			</div>
		{/if}

		{#if hc.length}
			<div class="card p-3 text-sm" role="note">
				<strong>Batasan wajib:</strong> kamar tidur dan kamar mandi di lantai dasar (akses tanpa undakan).
			</div>
		{/if}

		<p class="text-sm text-[#4b5058]">Saran kamar tidur untuk penghuni: {range.min}–{range.max}. Batas versi ini: kamar tidur 6, kamar mandi 4.</p>

		<div class="grid gap-3 sm:grid-cols-2">
			{#each rooms as r (r.roomId)}
				<RoomCard def={def(r.roomId)} entry={r} canInc={canIncrement(counted, r.roomId)}
					oncount={(d) => oncount(r.roomId, d)} onsize={(s) => onsize(r.roomId, s)}
					ondims={(d) => ondims(r.roomId, d)}
					onatmo={(a) => (rooms = rooms.map((x) => (x.roomId === r.roomId ? { ...x, atmosphere: a } : x)))}
					{onensuite} onindoor={(v) => update(r.roomId, { indoor: v })} />
			{/each}
		</div>

		<label class="block space-y-1">
			<span class="text-sm font-medium">Cerita tentang program ruang ({programStory.length}/{STORY_MAX})</span>
			<textarea class="card w-full p-3" rows="4" maxlength={STORY_MAX} bind:value={programStory}
				placeholder="Ceritakan hubungan antar ruang, alur keluarga, atau kebutuhan ruang khusus lainnya (opsional)"></textarea>
			<span class="text-xs text-[#4b5058]">{STORY_HINTS.program}</span>
		</label>

		{#if warnings.length}
			<ul class="space-y-2" aria-label="Peringatan">
				{#each warnings as w}
					<li class="card p-3 text-sm {w.severity === 'info' ? 'text-[var(--color-accent)]' : 'border-[var(--color-warning)] text-[var(--color-warning)]'}" data-warning={w.code}>{w.detail}</li>
				{/each}
			</ul>
		{/if}

		{#if rules.length}
			<div class="space-y-2">
				<h2 class="font-semibold">Kedekatan antar-ruang</h2>
				<div class="grid gap-3 sm:grid-cols-2">
					{#each rules.slice(0, MAX_ADJACENCY_CARDS) as rule (rule.ruleId)}
						<AdjacencyCard {rule} confirmed={confirmations[rule.ruleId] ?? true} onchange={(v) => (confirmations = { ...confirmations, [rule.ruleId]: v })} />
					{/each}
				</div>
			</div>
		{/if}

		<div class="flex justify-between gap-2 border-t border-[#e6e6df] pt-4">
			<a class="btn btn-ghost" href="/tahap-2?brief={briefId}">Kembali</a>
			<button type="button" class="btn btn-primary" disabled={budget.status === 'over' || saving} onclick={onnext}>Lanjut</button>
		</div>
		{#if error}<p class="text-[var(--color-error)]">{error}</p>{/if}
	</section>
	<BudgetBar {budget} {persons} />
{:else if error}
	<p class="text-[var(--color-error)]">{error}</p>
{/if}
