<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import WizardShell from '$lib/components/WizardShell.svelte';
	import ChoiceCards from '$lib/components/ChoiceCards.svelte';
	import ChipPicker from '$lib/components/ChipPicker.svelte';
	import Stepper from '$lib/components/Stepper.svelte';
	import Slider5 from '$lib/components/Slider5.svelte';
	import ImagePair from '$lib/components/ImagePair.svelte';
	import CoinAllocator from '$lib/components/CoinAllocator.svelte';
	import {
		COINS_TOTAL, F3_MAX, HOUSEHOLD_GROUPS, HOUSEHOLD_MAX, extraPath, isValidAnswer, pairsFor, question, quickPath,
		type Answers, type RowId
	} from '$lib/onboarding/questions';
	import { buildProfile } from '$lib/onboarding/signals';
	import { STORY_HINTS, STORY_MAX, emptyStory, entryOf, upsertEntry, type OwnerStory } from '$lib/onboarding/story';
	import { jakartaIso } from '$lib/onboarding/meta';
	import { api, briefIdFromUrl, loadDraft, saveDraft, type Draft } from '$lib/client/draft.svelte';

	const briefId = $derived(briefIdFromUrl(page.url));
	const step = $derived(page.params.step as 'S0' | RowId | 'pilih');
	const phase = $derived<'quick' | 'extra'>(page.url.searchParams.get('phase') === 'extra' ? 'extra' : 'quick');

	let draft = $state<Draft | null>(null);
	let value = $state<any>(null);
	let valueStep = $state<string | null>(null);
	let existingStory = $state<OwnerStory | null>(null);
	let storyText = $state('');
	let saving = $state(false);
	let error = $state('');

	function emptyValue(id: RowId): any {
		const q = question(id);
		switch (q.form) {
			case 'multi': return [];
			case 'household': return { adults: 0, toddlers: 0, schoolAge: 0, teens: 0, elderly: 0, liveInHelper: 0, pets: false };
			case 'matrix': case 'pairs': return {};
			case 'coins': return Object.fromEntries(q.options.map((o) => [o.id, 0]));
			case 'text': return '';
			default: return null;
		}
	}

	// (Re)initialise the screen whenever the step changes.
	$effect(() => {
		const id = briefId;
		const s = step;
		if (!id) { goto('/'); return; }
		const d = loadDraft(id);
		draft = d;
		error = '';
		if (s === 'pilih') return;
		if (s === 'S0') {
			value = '';
			valueStep = 'S0';
			api<{ parts: Record<string, any> }>('GET', `/api/brief/${id}`)
				.then((r) => {
					if (step !== 'S0' || briefId !== id) return;
					const st = (r.parts.story as OwnerStory | null) ?? null;
					existingStory = st;
					storyText = entryOf(st, 'profil');
				})
				.catch(() => {});
			return;
		}
		const own = d.answers[s];
		const pre = d.persona?.profile.answers?.[s];
		const src = own?.status === 'answered' ? own.value : pre?.status === 'answered' ? pre.value : undefined;
		value = src !== undefined ? structuredClone(src) : emptyValue(s);
		valueStep = s;
	});

	const q = $derived(step === 'pilih' || step === 'S0' ? null : question(step));
	const answers = $derived<Answers>(draft?.answers ?? {});
	const sequence = $derived<('S0' | RowId)[]>(phase === 'quick' ? ['S0', ...quickPath(answers)] : extraPath(answers));
	const index = $derived(step === 'pilih' ? -1 : sequence.indexOf(step));
	const pathRows = $derived<RowId[]>(draft?.path === 'full' || phase === 'extra'
		? [...new Set([...quickPath(answers), ...extraPath(answers)])] : quickPath(answers));
	const done = $derived(pathRows.filter((r) => answers[r] !== undefined).length);
	const progress = $derived(step === 'S0' ? 0 : (done + 1) / Math.max(1, pathRows.length + 1));
	const valid = $derived(q ? (q.form === 'text' ? isValidAnswer(q.id, value) : isValidAnswer(q.id, value, phase)) : false);

	function href(id: 'S0' | RowId | 'pilih', ph: 'quick' | 'extra' = phase) {
		return `/tahap-1/${id}?brief=${briefId}${ph === 'extra' && id !== 'pilih' && id !== 'S0' ? '&phase=extra' : ''}`;
	}

	function commit(next: Answers) {
		if (!draft) return;
		draft.answers = next;
		saveDraft(draft);
	}

	async function advance(nextAnswers: Answers) {
		const seq = phase === 'quick' ? ['S0' as const, ...quickPath(nextAnswers)] : extraPath(nextAnswers);
		const i = seq.indexOf(step as 'S0' | RowId);
		const nxt = seq[i + 1];
		if (nxt) return goto(href(nxt));
		if (phase === 'quick') return goto(href('pilih'));
		return finish('full');
	}

	async function onS0Next() {
		if (!briefId) return;
		if (storyText.trim().length > 0 || entryOf(existingStory, 'profil') !== '') {
			saving = true; error = '';
			try {
				const next = upsertEntry(existingStory ?? emptyStory(briefId), 'profil', storyText, jakartaIso());
				await api('PUT', `/api/brief/${briefId}/story`, next);
				existingStory = next;
			} catch (e) {
				error = `Gagal menyimpan: ${e}`;
				saving = false;
				return;
			}
			saving = false;
		}
		await goto(href('A1', 'quick'));
	}

	async function onS0Skip() {
		if (!briefId) return;
		if (existingStory && entryOf(existingStory, 'profil') !== '') {
			saving = true; error = '';
			try {
				const next = upsertEntry(existingStory, 'profil', '', jakartaIso());
				await api('PUT', `/api/brief/${briefId}/story`, next);
				existingStory = next;
			} catch (e) {
				error = `Gagal menyimpan: ${e}`;
				saving = false;
				return;
			}
			saving = false;
		}
		await goto(href('A1', 'quick'));
	}

	function onnext() {
		if (!q) return;
		const next = { ...answers };
		if (q.form === 'text' && (value ?? '').trim() === '') next[q.id] = { status: 'skipped' };
		else {
			let v = structuredClone($state.snapshot(value));
			if (q.form === 'pairs') v = Object.fromEntries(pairsFor(phase).map((p) => [p, v[p]]));
			next[q.id] = { status: 'answered', value: v };
		}
		commit(next);
		advance(next);
	}

	function onskip() {
		if (!q) return;
		const next = { ...answers };
		// Second E1 visit: keep an answered pair 1, record nothing new for pairs 2–3.
		if (!(phase === 'extra' && q.id === 'E1' && next.E1?.status === 'answered')) next[q.id] = { status: 'skipped' };
		commit(next);
		advance(next);
	}

	function onback() {
		if (step === 'S0') return goto('/');
		if (step === 'pilih') return goto(href(quickPath(answers).at(-1)!, 'quick'));
		if (index > 0) return goto(href(sequence[index - 1]));
		if (phase === 'extra') return goto(href('pilih'));
		return goto('/');
	}

	async function finish(path: 'quick' | 'full') {
		if (!draft || !briefId) return;
		saving = true; error = '';
		try {
			draft.path = path;
			saveDraft(draft);
			await api('PUT', `/api/brief/${briefId}/profile`, buildProfile(briefId, path, $state.snapshot(draft.answers) as Answers, jakartaIso()));
			await goto(`/tahap-2?brief=${briefId}`);
		} catch (e) { error = `Gagal menyimpan: ${e}`; } finally { saving = false; }
	}

	function moreRows() {
		if (!draft) return;
		draft.path = 'full';
		saveDraft(draft);
		goto(href(extraPath(answers)[0], 'extra'));
	}
	const stageLabel = 'Tahap 1 dari 3 · Cerita Rumahmu';
	const persons = $derived(q?.form === 'household' && value ? HOUSEHOLD_GROUPS.reduce((s, g) => s + (value[g.id] ?? 0), 0) : 0);
</script>

<svelte:head><title>Cerita Rumahmu · SILABS</title></svelte:head>

{#if step === 'S0' && draft && valueStep === 'S0'}
	<WizardShell {stageLabel} title="Ceritakan rumah impianmu dengan kata-katamu sendiri"
		why="Ceritamu disimpan apa adanya untuk dibaca arsitek AI — hal-hal penting yang tidak muat di pilihan ganda."
		progress={0} nextDisabled={saving} onback={onback} onskip={onS0Skip} onnext={onS0Next}>
		<label class="block space-y-2">
			<span class="sr-only">Ceritakan rumah impianmu dengan kata-katamu sendiri</span>
			<textarea class="card w-full p-3" rows="8" maxlength={STORY_MAX} bind:value={storyText}
				placeholder="Tulis dengan bahasamu sendiri (opsional)"></textarea>
			<div class="text-xs text-[#4b5058]">{storyText.length}/{STORY_MAX}</div>
			<p class="text-xs text-[#4b5058]">{STORY_HINTS.profil}</p>
		</label>
		{#if error}<p class="mt-2 text-[var(--color-error)]">{error}</p>{/if}
	</WizardShell>
{:else if step === 'pilih'}
	<section class="mx-auto max-w-[640px] space-y-5">
		<p class="text-sm font-medium text-[var(--color-accent)]">{stageLabel}</p>
		<h1 class="text-2xl font-bold">Jalur cepat selesai 🎉</h1>
		<p class="text-[#4b5058]">Mau menceritakan lebih banyak (suasana, tempat makan, yang butuh tenang, pemandangan), atau lanjut ke lokasi?</p>
		<div class="grid gap-3 sm:grid-cols-2">
			<button type="button" class="btn btn-ghost" onclick={moreRows}>Ceritakan lebih banyak</button>
			<button type="button" class="btn btn-primary" disabled={saving} onclick={() => finish('quick')}>Lanjut ke lokasi</button>
		</div>
		<button type="button" class="tap text-sm text-[var(--color-accent)] underline" onclick={onback}>Kembali</button>
		{#if error}<p class="text-[var(--color-error)]">{error}</p>{/if}
	</section>
{:else if q && draft && valueStep === step}
	<WizardShell {stageLabel} title={q.text} why={q.why} {progress} sensitive={q.sensitive} nextDisabled={!valid}
		nextLabel={phase === 'extra' && q.id === 'F3' ? 'Selesai, lanjut ke lokasi' : 'Lanjut'} {onback} {onskip} {onnext}>
		{#if q.form === 'single' || q.form === 'yesno'}
			<ChoiceCards options={q.options} bind:value name={q.id} labelledby="question-title" />
		{:else if q.form === 'multi'}
			<ChipPicker options={q.options} bind:value max={q.maxChoices} labelledby="question-title" />
		{:else if q.form === 'household'}
			<div class="card divide-y divide-[#eee] px-3" role="group" aria-labelledby="question-title">
				{#each HOUSEHOLD_GROUPS as g (g.id)}
					<Stepper label={g.label} bind:value={value[g.id]} min={0} max={HOUSEHOLD_MAX} />
				{/each}
				<label class="tap flex cursor-pointer items-center justify-between gap-3 py-2">
					<span>Hewan peliharaan</span>
					<input type="checkbox" class="h-5 w-5" bind:checked={value.pets} />
				</label>
			</div>
			{#if persons === 0}<p class="mt-2 text-sm text-[var(--color-warning)]">Isi minimal satu penghuni, atau pilih Lewati.</p>{/if}
			<p class="mt-2 text-xs text-[#4b5058]">Kami hanya menyimpan jumlah per kelompok usia — tanpa nama atau tanggal lahir.</p>
		{:else if q.form === 'matrix'}
			<div class="space-y-4">
				{#each q.matrixRows ?? [] as row (row.id)}
					<div>
						<p class="mb-2 font-medium" id="row-{row.id}">{row.label}</p>
						<ChoiceCards options={q.options} bind:value={value[row.id]} name="{q.id}-{row.id}" labelledby="row-{row.id}" columns={3} />
					</div>
				{/each}
			</div>
		{:else if q.form === 'slider5'}
			<Slider5 bind:value ends={q.ends!} name={q.id} labelledby="question-title" />
		{:else if q.form === 'pairs'}
			<div class="space-y-4">
				{#each pairsFor(phase) as pid (pid)}
					{@const pair = q.pairs!.find((p) => p.id === pid)!}
					<ImagePair pairId={pid} a={pair.a} b={pair.b} bind:value={value[pid]} />
				{/each}
			</div>
		{:else if q.form === 'coins'}
			<CoinAllocator options={q.options} bind:value total={COINS_TOTAL} />
		{:else if q.form === 'text'}
			<label class="block">
				<span class="sr-only">Ceritamu</span>
				<textarea class="card min-h-[140px] w-full p-3" maxlength={F3_MAX} bind:value placeholder="Opsional"></textarea>
				<span class="text-xs text-[#4b5058]">{(value ?? '').length}/{F3_MAX} · teks bebas, tidak ditafsirkan otomatis</span>
			</label>
		{/if}
		{#if error}<p class="mt-2 text-[var(--color-error)]">{error}</p>{/if}
	</WizardShell>
{/if}
