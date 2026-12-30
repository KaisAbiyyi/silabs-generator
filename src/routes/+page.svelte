<script lang="ts">
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { getAgentStatus } from '$lib/client/agent';
	import { AGENT_IDS } from '$lib/agents';
	import { api, saveDraft } from '$lib/client/draft.svelte';
	import { PERSONA_IDS } from '$lib/onboarding/personas';

	type BriefRow = { briefId: string; active: boolean; model: boolean; parts: Record<string, boolean> };
	let briefs = $state<BriefRow[]>([]);
	let persona = $state<string>(PERSONA_IDS[0]);
	let fileInput: HTMLInputElement;
	let busy = $state(false);
	let error = $state('');

	async function refresh() {
		briefs = (await api<{ briefs: BriefRow[] }>('GET', '/api/brief')).briefs;
	}
	let agentReady = $state<boolean | null>(null);

	onMount(() => {
		void refresh().catch((e) => { error = String(e); });
		// One ready agent is enough to start a design.
		void Promise.allSettled(AGENT_IDS.map((id) => getAgentStatus(page.data.agentToken, id)))
			.then((results) => { agentReady = results.some((r) => r.status === 'fulfilled' && r.value.ready); });
	});

	async function start(withPersona: boolean) {
		busy = true; error = '';
		try {
			const r = await api<{ brief: { briefId: string }; persona: any }>('POST', '/api/brief', withPersona ? { persona } : {});
			saveDraft({ briefId: r.brief.briefId, persona: r.persona, answers: {}, path: 'quick' });
			await goto(`/tahap-1/S0?brief=${r.brief.briefId}`);
		} catch (e) { error = String(e); } finally { busy = false; }
	}

	async function remove(id: string) {
		if (!confirm('Hapus semua jawaban brief ini dari komputer?')) return;
		await api('DELETE', `/api/brief/${id}`);
		await refresh();
	}

	/** A .bomc from disk gets a brief of its own, which is where Studio keeps the house. */
	async function openFile(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		busy = true; error = '';
		let id = '';
		try {
			id = (await api<{ brief: { briefId: string } }>('POST', '/api/brief', {})).brief.briefId;
			const saved = await fetch(`/api/brief/${id}/model`, {
				method: 'PUT', headers: { 'x-silabs-token': page.data.agentToken, 'content-type': 'application/octet-stream' }, body: file
			});
			if (!saved.ok) throw new Error(saved.status === 400 ? 'File ini bukan .bomc yang bisa dibuka SILABS.' : saved.status === 413 ? 'File terlalu besar (maksimal 64 MB).' : 'File tidak bisa disimpan. Muat ulang halaman, lalu coba lagi.');
			await goto(`/studio?brief=${id}`);
		} catch (e) {
			if (id) await api('DELETE', `/api/brief/${id}`).catch(() => {});
			error = e instanceof Error ? e.message : String(e);
		} finally { busy = false; }
	}

	const canReview = (b: BriefRow) => b.parts.summary || b.parts.program;
	function resumeHref(b: BriefRow) {
		if (canReview(b)) return `/ringkasan?brief=${b.briefId}`;
		if (b.parts.site) return `/tahap-3?brief=${b.briefId}`;
		if (b.parts.profile) return `/tahap-2?brief=${b.briefId}`;
		return `/tahap-1/S0?brief=${b.briefId}`;
	}
</script>

<svelte:head><title>SILABS · Onboarding</title></svelte:head>

<section class="mx-auto max-w-[640px] space-y-6">
	<div class="space-y-2">
		<h1 class="text-3xl font-bold">Ceritakan rumah yang kamu impikan</h1>
		<p class="text-[#4b5058]">Tiga tahap singkat: <strong>Cerita Rumahmu</strong>, <strong>Di Mana Rumahmu?</strong>, dan <strong>Ruang Apa Saja?</strong>. Semua pertanyaan boleh dilewati. Jawabanmu disimpan di komputer ini sebagai data contoh, lalu dibaca agent desain setelah kamu menekan <em>Mulai desain</em>.</p>
	</div>

	<a class="card flex items-center gap-3 p-4" href="/siapkan">
		<span aria-hidden="true" class="h-3 w-3 rounded-full {agentReady === null ? 'bg-[#cfcfc6]' : agentReady ? 'bg-[var(--color-accent)]' : 'bg-[var(--color-error)]'}"></span>
		<span class="font-semibold">0 · Siapkan agent desain</span>
		<span class="text-sm">{agentReady === null ? 'Memeriksa…' : agentReady ? 'Siap' : 'Belum siap'}</span>
	</a>

	<div class="card space-y-4 p-5">
		<button class="btn btn-primary w-full" disabled={busy} onclick={() => start(false)}>Mulai</button>
		<div class="flex flex-col gap-2 sm:flex-row sm:items-end">
			<label class="flex-1 text-sm">
				<span class="mb-1 block font-medium">Muat contoh</span>
				<select class="tap w-full rounded-[12px] border border-[#d9d9d2] bg-white px-3" bind:value={persona} aria-label="Pilih persona contoh">
					{#each PERSONA_IDS as id}<option value={id}>{id}</option>{/each}
				</select>
			</label>
			<button class="btn btn-ghost" disabled={busy} onclick={() => start(true)}>Muat contoh</button>
		</div>
		<div class="border-t border-[#e6e6df] pt-4">
			<button class="btn btn-ghost w-full" disabled={busy} onclick={() => fileInput.click()}>Buka file .bomc</button>
			<input bind:this={fileInput} type="file" accept=".bomc" class="sr-only-input" tabindex="-1" aria-label="File .bomc" onchange={openFile} />
		</div>
		{#if error}<p role="alert" class="text-sm text-[var(--color-error)]">{error}</p>{/if}
	</div>

	{#if briefs.length}
		<div class="space-y-2">
			<h2 class="text-lg font-semibold">Brief di komputer ini</h2>
			<ul class="space-y-2" aria-label="Daftar brief">
				{#each briefs as b (b.briefId)}
					<li class="card flex flex-wrap items-center justify-between gap-2 p-3" data-brief={b.briefId}>
						<div>
							<code class="text-sm">{b.briefId}</code>
							{#if b.active}<span class="ml-2 rounded-full bg-[#eef5f2] px-2 py-0.5 text-xs text-[var(--color-accent)]">aktif</span>{/if}
							{#if b.model}<span class="ml-2 rounded-full bg-[#f0f0ea] px-2 py-0.5 text-xs">3D tersimpan</span>{/if}
						</div>
						<div class="flex flex-wrap gap-2">
							{#if b.model || b.parts.summary}
								<a class="btn btn-primary" href="/studio?brief={b.briefId}">Buka 3D</a>
								{#if canReview(b)}<a class="btn btn-ghost" href="/ringkasan?brief={b.briefId}">Perbaiki ringkasan</a>{/if}
							{:else}
								<a class="btn btn-ghost" href={resumeHref(b)}>Lanjutkan</a>
							{/if}
							<button class="btn btn-danger" onclick={() => remove(b.briefId)}>Hapus brief</button>
						</div>
					</li>
				{/each}
			</ul>
		</div>
	{/if}
</section>
