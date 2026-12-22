<script lang="ts">
	// Ringkasan (plan C-SUM): rate every item, correct up to 200 characters, then "Mulai desain" saves and activates.
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { buildSummary, buildSummaryDocument, CORRECTION_MAX, type Rating, type SummaryItem } from '$lib/onboarding/summary';
	import { briefSections, SECTION_TITLES } from '$lib/onboarding/designBrief';
	import { STORY_HINTS, STORY_MAX, emptyStory, entryOf, upsertEntry, type OwnerStory } from '$lib/onboarding/story';
	import { jakartaIso } from '$lib/onboarding/meta';
	import { api, briefIdFromUrl } from '$lib/client/draft.svelte';

	const AGENT_LINE = 'Panggil read_brief() lalu desain rumah sesuai brief.';
	const STAGES = [
		{ n: 1, title: 'Cerita Rumahmu', back: (id: string) => `/tahap-1/A1?brief=${id}` },
		{ n: 2, title: 'Di Mana Rumahmu?', back: (id: string) => `/tahap-2?brief=${id}` },
		{ n: 3, title: 'Ruang Apa Saja?', back: (id: string) => `/tahap-3?brief=${id}` }
	] as const;
	const RATINGS: { id: Exclude<Rating, null>; label: string }[] = [
		{ id: 'correct', label: 'Benar' },
		{ id: 'fix', label: 'Perlu dibetulkan' },
		{ id: 'wrong', label: 'Salah' }
	];

	const briefId = $derived(briefIdFromUrl(page.url));
	let items = $state<SummaryItem[]>([]);
	let loaded = $state(false);
	let busy = $state(false);
	let error = $state('');
	let activated = $state(false);
	let copied = $state(false);
	let existingStory = $state<OwnerStory | null>(null);
	let pesanText = $state('');
	let pesanTimer: ReturnType<typeof setTimeout> | null = null;
	let pesanSave: Promise<void> = Promise.resolve();

	$effect(() => {
		const id = briefId;
		if (!id) { goto('/'); return; }
		(async () => {
			const r = await api<{ parts: Record<string, any> }>('GET', `/api/brief/${id}`);
			existingStory = (r.parts.story as OwnerStory | null) ?? null;
			pesanText = entryOf(existingStory, 'pesan');
			const fresh = buildSummary(r.parts.profile ?? null, r.parts.site ?? null, r.parts.program ?? null, existingStory, r.parts.summary ?? null);
			const prev: SummaryItem[] = r.parts.summary?.items ?? [];
			items = fresh.map((it) => {
				const p = prev.find((x) => x.itemId === it.itemId);
				return p ? { ...it, rating: p.rating, correction: p.correction } : it;
			});
			loaded = true;
		})().catch((e) => (error = String(e)));
	});

	function rate(i: number, r: Rating) {
		items[i].rating = r;
		if (r !== 'fix') items[i].correction = '';
	}

	function savePesan(): Promise<void> {
		const id = briefId;
		if (!id) return Promise.resolve();
		if (pesanTimer) { clearTimeout(pesanTimer); pesanTimer = null; }
		const text = pesanText;
		const save = pesanSave.catch(() => {}).then(async () => {
			if (text === entryOf(existingStory, 'pesan')) return;
			const next = upsertEntry(existingStory ?? emptyStory(id), 'pesan', text, jakartaIso());
			await api('PUT', `/api/brief/${id}/story`, next);
			existingStory = next;
			const first = items.find((item) => item.itemId === 'sec-1');
			if (first) first.text = `1. ${SECTION_TITLES[0]}\n${briefSections({ profile: null, site: null, program: null, story: next, summary: null })[0]}`;
		});
		pesanSave = save;
		return save;
	}
	function onPesanInput() {
		if (pesanTimer) clearTimeout(pesanTimer);
		pesanTimer = setTimeout(() => { void savePesan().catch((e) => (error = String(e))); }, 200);
	}

	async function start() {
		busy = true; error = '';
		try {
			await savePesan();
			const doc = buildSummaryDocument(briefId!, $state.snapshot(items), jakartaIso());
			await api('PUT', `/api/brief/${briefId}/summary`, doc);
			await api('POST', `/api/brief/${briefId}/activate`);
			activated = true;
		} catch (e) { error = String(e); } finally { busy = false; }
	}

	async function copy() {
		try { await navigator.clipboard.writeText(AGENT_LINE); copied = true; } catch { copied = false; }
	}
</script>

<svelte:head><title>Ringkasan · SILABS</title></svelte:head>

<section class="mx-auto max-w-[640px] space-y-6">
	<div class="space-y-1">
		<p class="text-sm font-medium text-[var(--color-accent)]">Ringkasan</p>
		<h1 class="text-2xl font-bold">Apakah kami sudah menangkap ceritamu dengan benar?</h1>
		<p class="text-sm text-[#4b5058]">Tandai setiap butir. Butir bertanda <em>tafsiran</em> adalah dugaan kami; <em>asumsi</em> adalah angka sementara.</p>
	</div>

	{#if !loaded && !error}<p role="status">Memuat…</p>{/if}

	{#each STAGES as st}
		{@const group = items.map((it, i) => ({ it, i })).filter((x) => x.it.stage === st.n)}
		<div class="space-y-3">
			<div class="flex items-center justify-between">
				<h2 class="text-lg font-semibold">{st.title}</h2>
				<a class="text-sm text-[var(--color-accent)] underline" href={st.back(briefId ?? '')}>Ubah jawaban</a>
			</div>
			{#if loaded && group.length === 0}<p class="text-sm text-[#4b5058]">Tahap ini dilewati.</p>{/if}
			{#each group as { it, i } (it.itemId)}
				<div class="card space-y-2 p-4" data-item={it.itemId}>
					<p class="whitespace-pre-wrap">{it.text}
						{#if it.interpretation}<span class="ml-1 rounded-full bg-[#fff4e0] px-2 py-0.5 text-xs text-[var(--color-warning)]">tafsiran</span>{/if}
						{#if it.assumption}<span class="ml-1 rounded-full bg-[#fff4e0] px-2 py-0.5 text-xs text-[var(--color-warning)]">asumsi</span>{/if}
					</p>
					<div role="radiogroup" aria-label="Penilaian: {it.text}" class="flex flex-wrap gap-2">
						{#each RATINGS as r}
							<label class="choice tap flex cursor-pointer items-center gap-2 px-3 py-1 text-sm {it.rating === r.id ? 'ring-2 ring-[var(--color-accent)]' : ''}">
								<input class="sr-only-input" type="radio" name="rate-{it.itemId}" value={r.id} checked={it.rating === r.id} onchange={() => rate(i, r.id)} />
								{r.label}
							</label>
						{/each}
					</div>
					{#if it.rating === 'fix'}
						<label class="block space-y-1">
							<span class="text-sm font-medium">Seharusnya bagaimana? ({items[i].correction.length}/{CORRECTION_MAX})</span>
							<textarea class="w-full rounded-[12px] border border-[#cfcfc6] p-2" rows="2" maxlength={CORRECTION_MAX} bind:value={items[i].correction}></textarea>
						</label>
					{/if}
				</div>
			{/each}
		</div>
	{/each}

	{#if error}<p class="text-sm text-[var(--color-error)]" role="alert">{error}</p>{/if}

	{#if !activated}
		<label class="block space-y-1">
			<span class="text-sm font-medium">Pesan untuk arsitek (AI) ({pesanText.length}/{STORY_MAX})</span>
			<textarea class="card w-full p-3" rows="4" maxlength={STORY_MAX} bind:value={pesanText}
				oninput={onPesanInput} onblur={() => { void savePesan().catch((e) => (error = String(e))); }}
				placeholder="Ada pesan khusus atau prioritas terakhir untuk arsitek AI? (opsional)"></textarea>
			<span class="text-xs text-[#4b5058]">{STORY_HINTS.pesan}</span>
		</label>
		<div class="flex justify-end border-t border-[#e6e6df] pt-4">
			<button type="button" class="btn btn-primary" disabled={!loaded || busy} onclick={start}>Mulai desain</button>
		</div>
	{:else}
		<div class="card space-y-3 p-5" data-testid="agent-panel">
			<h2 class="text-lg font-semibold">Brief aktif. Sekarang buka agent desainmu.</h2>
			<p class="text-sm">Ketik kalimat ini di Claude Code, Codex, atau Antigravity yang sudah tersambung ke Sibambo:</p>
			<code class="block rounded-[12px] bg-[#f0f0ea] p-3" data-testid="agent-line">{AGENT_LINE}</code>
			<div class="flex flex-wrap items-center gap-2">
				<button type="button" class="btn btn-ghost" onclick={copy}>Salin kalimat</button>
				{#if copied}<span class="text-sm text-[var(--color-accent)]" role="status">Tersalin.</span>{/if}
				<a class="btn btn-ghost" href="/">Kembali ke beranda</a>
			</div>
			<p class="text-xs text-[#4b5058]">Brief: <code>{briefId}</code> · data contoh (dummy)</p>
		</div>
	{/if}
</section>
