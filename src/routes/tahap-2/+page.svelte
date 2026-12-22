<script lang="ts">
	// Stage 2 — "Di Mana Rumahmu?" Screens L0–L6 (plan C-SITE, research tahap 2 §4).
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import MapStage, { type MapMode } from '$lib/components/MapStage.svelte';
	import WizardShell from '$lib/components/WizardShell.svelte';
	import {
		AREA_WARN_MAX, AREA_WARN_MIN, PRESETS, RISK_LABEL, RISK_LINK, RULES, areaM2, buildSiteDocument, buildSkippedSite,
		checkDrawnLot, edgeLength, edgeNormalAzimuth, normalizeRing, rectangleLonLat, ruleInRange, sectorLabel, toLocal, toLonLat,
		type LonLat, type Pin, type RuleKey, type SiteExternals, type SiteInputs, type SnapshotInfo
	} from '$lib/onboarding/site';
	import { personaSiteInputs } from '$lib/onboarding/personas';
	import { jakartaIso } from '$lib/onboarding/meta';
	import {
		COMPASS_DIRECTIONS, DIRECTION_LABELS, NOISE_LABELS, NOISE_LEVELS, POSITION_LABELS, SIDE_CONDITIONS,
		SIDE_CONDITION_LABELS, SITE_POSITIONS, SOIL_NOTE_MAX, STORY_HINTS, STORY_MAX, emptyStory, entryOf,
		setSiteFacts, upsertEntry,
		type CompassDirection, type NoiseLevel, type OwnerStory, type SideCondition, type SiteFacts, type SitePosition
	} from '$lib/onboarding/story';
	import { api, briefIdFromUrl, loadDraft } from '$lib/client/draft.svelte';

	type LotTab = 'drawn' | 'dimensions' | 'preset';
	const STEPS = ['L0', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6'] as const;
	const briefId = $derived(briefIdFromUrl(page.url));

	let step = $state<number | 'LF'>(0);
	let mapRef = $state<ReturnType<typeof MapStage> | null>(null);
	let error = $state('');
	let busy = $state(false);

	// Story & LF (map-free)
	let existingStory = $state<OwnerStory | null>(null);
	let lokasiText = $state('');
	let lfLotWidthM = $state('');
	let lfLotDepthM = $state('');
	let lfPosition = $state<SitePosition | ''>('');
	let lfFacing = $state<CompassDirection | ''>('');
	let lfFrontRoadWidthM = $state('');
	let lfSideCondition = $state<SideCondition | ''>('');
	let lfSideWidthM = $state('');
	let lfNoise = $state<NoiseLevel | ''>('');
	let lfWindFrom = $state<CompassDirection | ''>('');
	let lfTempMin = $state('');
	let lfTempMax = $state('');
	let lfSoilNote = $state('');

	// L1
	let query = $state('');
	let results = $state<{ name: string; lat: number; lon: number; type: string }[]>([]);
	let searchMsg = $state('');
	// L2
	let pin = $state<Pin | null>(null);
	// L3
	let lotTab = $state<LotTab>('dimensions');
	let drawnRing = $state<LonLat[] | null>(null);
	let drawMsg = $state('');
	let widthM = $state(8);
	let depthM = $state(15);
	let rotationDeg = $state(0);
	let presetId = $state<string>('8x15');
	// L4
	let frontEdges = $state<number[]>([]);
	let edgesSkipped = $state(false);
	// L5
	let rules = $state<Record<RuleKey, number | null>>({ kdbPercent: null, klb: null, gsbFrontM: null, gsbSideM: null, gsbRearM: null, maxFloors: null });
	let unknown = $state<Record<RuleKey, boolean>>({ kdbPercent: true, klb: true, gsbFrontM: true, gsbSideM: true, gsbRearM: true, maxFloors: true });
	// L6
	let doc = $state<ReturnType<typeof buildSiteDocument> | null>(null);
	let saved = $state(false);

	// ---- persona pre-fill (user still walks every screen) ----
	let prefilled = false;
	$effect(() => {
		const id = briefId;
		if (!id) { goto('/'); return; }
		if (prefilled) return;
		prefilled = true;
		api<{ parts: Record<string, any> }>('GET', `/api/brief/${id}`)
			.then((r) => {
				const st = (r.parts.story as OwnerStory | null) ?? null;
				existingStory = st;
				lokasiText = entryOf(st, 'lokasi');
				const sf = st?.siteFacts;
				if (sf && sf.status === 'answered') {
					if (sf.lotWidthM !== undefined) lfLotWidthM = String(sf.lotWidthM);
					if (sf.lotDepthM !== undefined) lfLotDepthM = String(sf.lotDepthM);
					if (sf.position) lfPosition = sf.position;
					if (sf.facing) lfFacing = sf.facing;
					if (sf.frontRoadWidthM !== undefined) lfFrontRoadWidthM = String(sf.frontRoadWidthM);
					if (sf.sideCondition) lfSideCondition = sf.sideCondition;
					if (sf.sideWidthM !== undefined) lfSideWidthM = String(sf.sideWidthM);
					if (sf.noise) lfNoise = sf.noise;
					if (sf.windFrom) lfWindFrom = sf.windFrom;
					if (sf.dayTempC) { lfTempMin = String(sf.dayTempC.min); lfTempMax = String(sf.dayTempC.max); }
					if (sf.soilNote) lfSoilNote = sf.soilNote;
				}
			})
			.catch(() => {});
		const persona = loadDraft(id).persona;
		const inputs = persona ? personaSiteInputs(persona) : null;
		if (!persona || !inputs || persona.site.skip) return;
		const s = persona.site;
		pin = inputs.point;
		lotTab = s.lot.source;
		if (s.lot.source === 'drawn') drawnRing = normalizeRing(inputs.lot.polygonLonLat, inputs.point);
		if (s.lot.source === 'dimensions') { widthM = s.lot.widthM!; depthM = s.lot.depthM!; rotationDeg = s.lot.rotationDeg ?? 0; }
		if (s.lot.source === 'preset') presetId = s.lot.presetId ?? '8x15';
		if (s.frontEdges) frontEdges = [...s.frontEdges]; else edgesSkipped = true;
		for (const r of RULES) { rules[r.key] = s.rules[r.key]; unknown[r.key] = s.rules[r.key] === null; }
	});

	// ---- derived lot ----
	const preset = $derived(PRESETS.find((p) => p.id === presetId) ?? PRESETS[1]);
	const lot = $derived.by((): LonLat[] | null => {
		if (!pin) return null;
		if (lotTab === 'drawn') return drawnRing;
		if (lotTab === 'dimensions') return dimsValid ? rectangleLonLat(pin, widthM, depthM, rotationDeg) : null;
		return rectangleLonLat(pin, preset.widthM, preset.depthM, 0);
	});
	const dimsValid = $derived(widthM >= 3 && widthM <= 100 && depthM >= 3 && depthM <= 100 && rotationDeg >= 0 && rotationDeg <= 359);
	const ringM = $derived(pin && lot ? lot.map((p) => toLocal(pin!, p)) : []);
	const lotArea = $derived(lot ? areaM2(lot) : 0);
	const shortestEdge = $derived(ringM.length ? Math.min(...ringM.map((_, i) => edgeLength(ringM, i))) : 0);
	const mapMode = $derived<MapMode>(step === 1 ? 'pan' : step === 2 ? 'pin' : step === 3 && lotTab === 'drawn' ? 'draw' : step === 4 ? 'edges' : 'pan');
	const anyRuleAssumed = $derived(unknown.kdbPercent || unknown.gsbFrontM);
	const rulesValid = $derived(RULES.every((r) => unknown[r.key] || (rules[r.key] !== null && ruleInRange(r.key, Number(rules[r.key])))));

	// ---- actions ----
	function back() {
		if (step === 0) goto(`/tahap-1/pilih?brief=${briefId}`);
		else if (step === 'LF') step = 0;
		else step = step === 6 ? 5 : step - 1;
	}

	function parseOptNum(raw: string): number | undefined {
		const s = String(raw ?? '').trim();
		if (s === '') return undefined;
		const n = Number(s);
		return Number.isFinite(n) ? n : NaN;
	}

	const lfError = $derived.by(() => {
		const w = parseOptNum(lfLotWidthM), d = parseOptNum(lfLotDepthM);
		if (w !== undefined && (Number.isNaN(w) || w < 3 || w > 100 || Math.abs(w * 10 - Math.round(w * 10)) > 1e-6)) return 'Lebar lahan harus 3–100 m (kelipatan 0,1).';
		if (d !== undefined && (Number.isNaN(d) || d < 3 || d > 100 || Math.abs(d * 10 - Math.round(d * 10)) > 1e-6)) return 'Panjang lahan harus 3–100 m (kelipatan 0,1).';
		const fr = parseOptNum(lfFrontRoadWidthM), sw = parseOptNum(lfSideWidthM);
		if (fr !== undefined && (Number.isNaN(fr) || fr < 0.5 || fr > 30)) return 'Lebar jalan depan harus 0,5–30 m.';
		if (sw !== undefined && (Number.isNaN(sw) || sw < 0.5 || sw > 30)) return 'Lebar sisi samping harus 0,5–30 m.';
		const tmin = parseOptNum(lfTempMin), tmax = parseOptNum(lfTempMax);
		if ((tmin !== undefined) !== (tmax !== undefined)) return 'Isi suhu minimum dan maksimum, atau kosongkan keduanya.';
		if (tmin !== undefined && tmax !== undefined) {
			if (Number.isNaN(tmin) || Number.isNaN(tmax) || tmin < 15 || tmax > 45 || tmin > tmax) return 'Suhu siang harus antara 15–45 °C dan min ≤ maks.';
		}
		return '';
	});

	async function saveLF() {
		if (!briefId || lfError) return;
		busy = true; error = '';
		try {
			const w = parseOptNum(lfLotWidthM), d = parseOptNum(lfLotDepthM);
			const fr = parseOptNum(lfFrontRoadWidthM), sw = parseOptNum(lfSideWidthM);
			const tmin = parseOptNum(lfTempMin), tmax = parseOptNum(lfTempMax);
			const hasAny = w !== undefined || d !== undefined || lfPosition !== '' || lfFacing !== ''
				|| fr !== undefined || lfSideCondition !== '' || sw !== undefined || lfNoise !== ''
				|| lfWindFrom !== '' || (tmin !== undefined && tmax !== undefined) || lfSoilNote.trim() !== '';
			const facts: SiteFacts = hasAny
				? {
					status: 'answered',
					...(w !== undefined ? { lotWidthM: w } : {}),
					...(d !== undefined ? { lotDepthM: d } : {}),
					...(lfPosition ? { position: lfPosition } : {}),
					...(lfFacing ? { facing: lfFacing } : {}),
					...(fr !== undefined ? { frontRoadWidthM: fr } : {}),
					...(lfSideCondition ? { sideCondition: lfSideCondition } : {}),
					...(sw !== undefined ? { sideWidthM: sw } : {}),
					...(lfNoise ? { noise: lfNoise } : {}),
					...(lfWindFrom ? { windFrom: lfWindFrom } : {}),
					...(tmin !== undefined && tmax !== undefined ? { dayTempC: { min: tmin, max: tmax } } : {}),
					...(lfSoilNote.trim() !== '' ? { soilNote: lfSoilNote.trim() } : {})
				}
				: { status: 'skipped' };
			const now = jakartaIso();
			let nextStory = setSiteFacts(existingStory ?? emptyStory(briefId, now), facts, now);
			nextStory = upsertEntry(nextStory, 'lokasi', lokasiText, now);
			await api('PUT', `/api/brief/${briefId}/story`, nextStory);
			existingStory = nextStory;
			await api('PUT', `/api/brief/${briefId}/site`, buildSkippedSite(briefId));
			await goto(`/tahap-3?brief=${briefId}`);
		} catch (e) { error = String(e); } finally { busy = false; }
	}

	async function finishMap() {
		if (!briefId) return;
		if (lokasiText.trim() !== '' || entryOf(existingStory, 'lokasi') !== '') {
			busy = true; error = '';
			try {
				const next = upsertEntry(existingStory ?? emptyStory(briefId), 'lokasi', lokasiText, jakartaIso());
				await api('PUT', `/api/brief/${briefId}/story`, next);
				existingStory = next;
			} catch (e) { error = String(e); busy = false; return; }
			busy = false;
		}
		await goto(`/tahap-3?brief=${briefId}`);
	}

	async function skipStage() {
		busy = true;
		try {
			const current = await api<{ parts: { story: OwnerStory | null } }>('GET', `/api/brief/${briefId}`);
			const nextStory = setSiteFacts(current.parts.story ?? emptyStory(briefId!), { status: 'skipped' });
			await api('PUT', `/api/brief/${briefId}/story`, nextStory);
			existingStory = nextStory;
			await api('PUT', `/api/brief/${briefId}/site`, buildSkippedSite(briefId!));
			await goto(`/tahap-3?brief=${briefId}`);
		} catch (e) { error = String(e); } finally { busy = false; }
	}

	async function search(e: KeyboardEvent) {
		if (e.key !== 'Enter') return;
		e.preventDefault();
		const q = query.trim();
		if (q.length < 2) return;
		searchMsg = 'Mencari…';
		try {
			const res = await fetch(`/api/geo/search?q=${encodeURIComponent(q)}`);
			if (res.status === 429) { searchMsg = 'Pencarian sedang dibatasi. Tunggu sebentar lalu tekan Enter lagi, atau geser peta sendiri.'; results = []; return; }
			if (!res.ok) { searchMsg = 'Pencarian gagal. Geser dan perbesar peta sendiri.'; results = []; return; }
			results = (await res.json()).results;
			searchMsg = results.length ? '' : 'Tidak ketemu. Coba nama kelurahan atau kecamatan.';
		} catch { searchMsg = 'Pencarian gagal. Geser dan perbesar peta sendiri.'; }
	}
	function choose(r: { lat: number; lon: number }) { mapRef?.flyTo(r.lon, r.lat, 17); results = []; }

	function onpin(p: Pin) {
		const moved = pin && (pin.lat !== p.lat || pin.lon !== p.lon);
		pin = p;
		if (moved && lotTab === 'drawn') drawnRing = null;
	}
	function pinAtCentre() { const c = mapRef?.centre(); if (c) onpin(c); }

	function ondrawn(ring: LonLat[]) {
		if (!pin) return;
		const r = checkDrawnLot(pin, ring);
		if (!r.ok) { drawMsg = r.message; drawnRing = null; mapRef?.clearDrawing(); return; }
		drawMsg = '';
		drawnRing = r.ring;
		frontEdges = frontEdges.filter((i) => i < r.ring.length);
	}
	function selectTab(t: LotTab) {
		lotTab = t;
		frontEdges = t === 'preset' ? [0] : [];
		edgesSkipped = false;
	}
	function toggleEdge(i: number) {
		edgesSkipped = false;
		frontEdges = frontEdges.includes(i) ? frontEdges.filter((x) => x !== i) : [...frontEdges, i].sort((a, b) => a - b);
	}

	function nextFrom3() { if (lotTab === 'preset' && frontEdges.length === 0) frontEdges = [0]; step = 4; }

	async function compute() {
		if (!pin || !lot) return;
		busy = true; error = ''; saved = false;
		const inputs: SiteInputs = {
			point: pin,
			lot: {
				source: lotTab, polygonLonLat: lot,
				...(lotTab === 'dimensions' ? { widthM, depthM, rotationDeg } : {}),
				...(lotTab === 'preset' ? { widthM: preset.widthM, depthM: preset.depthM, rotationDeg: 0, presetId: preset.id } : {})
			},
			frontEdges: edgesSkipped || frontEdges.length === 0 ? null : frontEdges,
			rules: Object.fromEntries(RULES.map((r) => [r.key, unknown[r.key] ? null : Number(rules[r.key])])) as Record<RuleKey, number | null>
		};
		try {
			const ext = await api<SiteExternals>('POST', `/api/brief/${briefId}/site/context`, { point: pin });
			doc = buildSiteDocument(briefId!, inputs, ext, { status: 'not-fetched' }, jakartaIso());
			step = 6;
			// Snapshot after the summary card renders (C-SITE 8). Failure never blocks.
			await new Promise((r) => requestAnimationFrame(() => r(null)));
			let snap: SnapshotInfo = { status: 'failed' };
			try {
				const s = await mapRef?.snapshot();
				if (s) {
					const res = await fetch(`/api/brief/${briefId}/snapshot`, { method: 'PUT', headers: { 'content-type': 'image/png' }, body: s.blob });
					if (res.ok) snap = { status: 'answered', widthPx: s.widthPx, heightPx: s.heightPx };
				}
			} catch { snap = { status: 'failed' }; }
			doc = buildSiteDocument(briefId!, inputs, ext, snap, jakartaIso());
			await api('PUT', `/api/brief/${briefId}/site`, doc);
			saved = true;
		} catch (e) { error = String(e); } finally { busy = false; }
	}

	const fmt = (v: number, d = 1) => v.toLocaleString('id-ID', { maximumFractionDigits: d, minimumFractionDigits: 0 });
	const roadNote = $derived.by(() => {
		const s = doc?.surroundings as any;
		if (!s || s.status !== 'answered') return null;
		const big = (s.roads ?? []).find((r: any) => ['primary', 'secondary', 'trunk', 'motorway'].includes(r.class));
		const r = big ?? s.roads?.[0];
		return r ? `${big ? 'Dekat jalan besar' : 'Jalan terdekat'}${r.name ? ` (${r.name})` : ''} di sisi ${r.side}, ±${r.distanceM} m.` : null;
	});
	const TITLES = ['Lokasi rumahmu', 'Cari lokasinya', 'Taruh pin di lahanmu', 'Seberapa besar lahannya?', 'Sisi mana yang menghadap jalan?', 'Aturan lahan', 'Ringkasan lokasi'];
	const WHY = [
		'Lokasi menentukan arah matahari, iklim, dan aturan bangunan yang perlu dipertimbangkan desain.',
		'Cari nama kelurahan, kecamatan, atau jalan. Kami hanya mencari setelah kamu menekan Enter.',
		'Pin dipakai sebagai titik pusat lahan dan untuk mengambil data sekitar.',
		'Ukuran lahan membatasi berapa besar rumah yang bisa dibangun.',
		'Sisi jalan menentukan arah hadap rumah dan letak pintu masuk.',
		'KDB dan GSB membatasi luas lantai dasar. Kalau belum tahu, kami pakai asumsi sementara.',
		'Cek lagi ringkasan ini sebelum lanjut ke program ruang.'
	];
</script>

{#if step === 0}
	<WizardShell stageLabel="Tahap 2 dari 3 · Lokasi" title={TITLES[0]} why={WHY[0]} progress={0}
		onback={back} onskip={skipStage} onnext={() => (step = 1)}>
		<div class="card space-y-3 p-4">
			<p>Lokasi ini akan dikirim ke model AI yang kamu pilih untuk membantu desain. Ini data contoh/prototype.</p>
			<div class="grid gap-2 sm:grid-cols-2">
				<button type="button" class="btn btn-primary" onclick={() => (step = 1)} disabled={busy}>Pakai peta</button>
				<button type="button" class="btn btn-ghost" onclick={() => (step = 'LF')} disabled={busy}>Isi tanpa peta</button>
			</div>
			<button type="button" class="btn btn-ghost" onclick={skipStage} disabled={busy}>Lewati tahap lokasi</button>
		</div>
	</WizardShell>
{:else if step === 'LF'}
	<WizardShell stageLabel="Tahap 2 dari 3 · Lokasi" title="Ceritakan kondisi lahanmu (tanpa peta)"
		why="Isi sebisanya saja — semua kolom opsional. Data ini membantu arsitek AI merespons jalan, matahari, angin, dan kebisingan."
		progress={0.5} nextLabel="Lanjut ke program ruang" nextDisabled={busy || !!lfError}
		onback={back} onskip={skipStage} onnext={saveLF}>
		<div class="space-y-4">
			<div class="grid grid-cols-2 gap-3">
				<label class="space-y-1">
					<span class="text-sm font-medium">Lebar lahan (m)</span>
					<input class="tap w-full rounded-[12px] border border-[#cfcfc6] px-3" type="number" min="3" max="100" step="0.1" bind:value={lfLotWidthM} />
				</label>
				<label class="space-y-1">
					<span class="text-sm font-medium">Panjang lahan (m)</span>
					<input class="tap w-full rounded-[12px] border border-[#cfcfc6] px-3" type="number" min="3" max="100" step="0.1" bind:value={lfLotDepthM} />
				</label>
			</div>
			<div class="grid gap-3 sm:grid-cols-2">
				<label class="space-y-1">
					<span class="text-sm font-medium">Posisi lahan</span>
					<select class="tap w-full rounded-[12px] border border-[#cfcfc6] bg-white px-3" bind:value={lfPosition}>
						<option value="">Belum tahu</option>
						{#each SITE_POSITIONS as pos}<option value={pos}>{POSITION_LABELS[pos]}</option>{/each}
					</select>
				</label>
				<label class="space-y-1">
					<span class="text-sm font-medium">Menghadap</span>
					<select class="tap w-full rounded-[12px] border border-[#cfcfc6] bg-white px-3" bind:value={lfFacing}>
						<option value="">Belum tahu</option>
						{#each COMPASS_DIRECTIONS as dir}<option value={dir}>{DIRECTION_LABELS[dir]}</option>{/each}
					</select>
				</label>
			</div>
			<div class="grid gap-3 sm:grid-cols-3">
				<label class="space-y-1">
					<span class="text-sm font-medium">Lebar jalan depan (m)</span>
					<input class="tap w-full rounded-[12px] border border-[#cfcfc6] px-3" type="number" min="0.5" max="30" step="0.1" bind:value={lfFrontRoadWidthM} />
				</label>
				<label class="space-y-1">
					<span class="text-sm font-medium">Kondisi samping</span>
					<select class="tap w-full rounded-[12px] border border-[#cfcfc6] bg-white px-3" bind:value={lfSideCondition}>
						<option value="">Belum tahu</option>
						{#each SIDE_CONDITIONS as sc}<option value={sc}>{SIDE_CONDITION_LABELS[sc]}</option>{/each}
					</select>
				</label>
				<label class="space-y-1">
					<span class="text-sm font-medium">Lebar akses samping (m)</span>
					<input class="tap w-full rounded-[12px] border border-[#cfcfc6] px-3" type="number" min="0.5" max="30" step="0.1" bind:value={lfSideWidthM} />
				</label>
			</div>
			<div class="grid gap-3 sm:grid-cols-2">
				<label class="space-y-1">
					<span class="text-sm font-medium">Tingkat kebisingan</span>
					<select class="tap w-full rounded-[12px] border border-[#cfcfc6] bg-white px-3" bind:value={lfNoise}>
						<option value="">Belum tahu</option>
						{#each NOISE_LEVELS as nl}<option value={nl}>{NOISE_LABELS[nl]}</option>{/each}
					</select>
				</label>
				<label class="space-y-1">
					<span class="text-sm font-medium">Angin dominan dari</span>
					<select class="tap w-full rounded-[12px] border border-[#cfcfc6] bg-white px-3" bind:value={lfWindFrom}>
						<option value="">Belum tahu</option>
						{#each COMPASS_DIRECTIONS as dir}<option value={dir}>{DIRECTION_LABELS[dir]}</option>{/each}
					</select>
				</label>
			</div>
			<div class="grid grid-cols-2 gap-3">
				<label class="space-y-1">
					<span class="text-sm font-medium">Suhu siang min (°C)</span>
					<input class="tap w-full rounded-[12px] border border-[#cfcfc6] px-3" type="number" min="15" max="45" step="0.5" bind:value={lfTempMin} />
				</label>
				<label class="space-y-1">
					<span class="text-sm font-medium">Suhu siang maks (°C)</span>
					<input class="tap w-full rounded-[12px] border border-[#cfcfc6] px-3" type="number" min="15" max="45" step="0.5" bind:value={lfTempMax} />
				</label>
			</div>
			<label class="block space-y-1">
				<span class="text-sm font-medium">Catatan kondisi tanah ({lfSoilNote.length}/{SOIL_NOTE_MAX})</span>
				<input class="tap w-full rounded-[12px] border border-[#cfcfc6] px-3" type="text" maxlength={SOIL_NOTE_MAX} bind:value={lfSoilNote}
					placeholder="mis. lempung merah padat, muka air tanah ±1,8 m" />
			</label>
			<label class="block space-y-1">
				<span class="text-sm font-medium">Cerita tentang lokasi & lingkungan ({lokasiText.length}/{STORY_MAX})</span>
				<textarea class="card w-full p-3" rows="5" maxlength={STORY_MAX} bind:value={lokasiText}
					placeholder="Ceritakan suasana sekitar, lalu lintas, matahari sore, atau hal penting lainnya (opsional)"></textarea>
				<span class="text-xs text-[#4b5058]">{STORY_HINTS.lokasi}</span>
			</label>
			{#if lfError}<p class="text-sm text-[var(--color-error)]" role="alert">{lfError}</p>{/if}
			{#if error}<p class="text-sm text-[var(--color-error)]" role="alert">{error}</p>{/if}
		</div>
	</WizardShell>
{:else}
	<WizardShell stageLabel="Tahap 2 dari 3 · Lokasi" title={TITLES[step]} why={WHY[step]} progress={step / 6}
		onback={back}
		onskip={step === 3 ? () => { selectTab('preset'); nextFrom3(); } : step === 4 ? () => { edgesSkipped = true; frontEdges = []; step = 5; } : step === 5 ? () => { for (const r of RULES) unknown[r.key] = true; compute(); } : undefined}
		nextLabel={step === 5 ? 'Hitung' : step === 6 ? 'Lanjut ke program ruang' : 'Lanjut'}
		nextDisabled={busy || (step === 2 && !pin) || (step === 3 && !lot) || (step === 5 && !rulesValid) || (step === 6 && !saved)}
		onnext={() => { if (step === 3) nextFrom3(); else if (step === 5) compute(); else if (step === 6) finishMap(); else if (typeof step === 'number') step += 1; }}>
		<div class="space-y-4">
			{#if step === 1}
				<label class="block space-y-1">
					<span class="text-sm font-medium">Cari tempat (tekan Enter)</span>
					<input class="w-full rounded-[12px] border border-[#cfcfc6] px-3 py-2 tap" type="search" bind:value={query} onkeydown={search}
						placeholder="mis. Condongcatur, Sleman" maxlength="200" />
				</label>
				{#if searchMsg}<p class="text-sm" role="status">{searchMsg}</p>{/if}
				{#if results.length}
					<ul class="space-y-1" aria-label="Hasil pencarian">
						{#each results as r}
							<li><button type="button" class="tap w-full rounded-[12px] px-3 py-2 text-left hover:bg-[#efefe8]" onclick={() => choose(r)}>{r.name}</button></li>
						{/each}
					</ul>
				{/if}
				<p class="text-sm text-[#4b5058]">Atau geser dan perbesar peta sampai lahanmu terlihat.</p>
			{:else if step === 2}
				<p class="text-sm">Klik di peta tepat di lahanmu. Pin bisa digeser.</p>
				<button type="button" class="btn btn-ghost" onclick={pinAtCentre}>Taruh pin di tengah peta</button>
				{#if pin}<p class="text-sm" data-testid="pin">Pin: {pin.lat.toFixed(5)}, {pin.lon.toFixed(5)}</p>{/if}
			{:else if step === 3}
				<div role="tablist" aria-label="Cara mengisi lahan" class="flex flex-wrap gap-2">
					{#each [['drawn', 'Gambar di peta'], ['dimensions', 'Isi ukuran'], ['preset', 'Belum tahu']] as [id, label]}
						<button type="button" role="tab" aria-selected={lotTab === id} class="btn {lotTab === id ? 'btn-primary' : 'btn-ghost'}" onclick={() => selectTab(id as LotTab)}>{label}</button>
					{/each}
				</div>
				{#if lotTab === 'drawn'}
					<p class="text-sm">Klik sudut-sudut lahan di peta (3–12 titik), lalu klik titik pertama atau tekan Enter untuk menutup.</p>
					<button type="button" class="btn btn-ghost" onclick={() => { drawnRing = null; mapRef?.clearDrawing(); }}>Gambar ulang</button>
					{#if drawMsg}<p class="text-sm text-[var(--color-error)]" role="alert">{drawMsg}</p>{/if}
				{:else if lotTab === 'dimensions'}
					<div class="grid grid-cols-2 gap-3">
						<label class="space-y-1"><span class="text-sm font-medium">Lebar (m)</span>
							<input class="tap w-full rounded-[12px] border border-[#cfcfc6] px-3" type="number" min="3" max="100" step="0.5" bind:value={widthM} /></label>
						<label class="space-y-1"><span class="text-sm font-medium">Panjang (m)</span>
							<input class="tap w-full rounded-[12px] border border-[#cfcfc6] px-3" type="number" min="3" max="100" step="0.5" bind:value={depthM} /></label>
					</div>
					<label class="block space-y-1"><span class="text-sm font-medium">Putar agar sejajar jalan: {rotationDeg}°</span>
						<input class="w-full" type="range" min="0" max="359" step="1" bind:value={rotationDeg} /></label>
					{#if !dimsValid}<p class="text-sm text-[var(--color-error)]">Lebar dan panjang harus 3–100 m.</p>{/if}
				{:else}
					<div role="radiogroup" aria-label="Contoh ukuran lahan" class="grid grid-cols-1 gap-3 sm:grid-cols-3">
						{#each PRESETS as p}
							<label class="choice flex cursor-pointer items-center gap-2 p-3">
								<input class="sr-only-input" type="radio" name="preset" value={p.id} bind:group={presetId} />
								<span>{p.widthM}×{p.depthM} m = {p.widthM * p.depthM} m²</span>
							</label>
						{/each}
					</div>
					<p class="text-sm text-[var(--color-warning)]">Ini contoh ukuran (asumsi), menghadap utara.</p>
				{/if}
				<p class="text-sm font-medium text-[var(--color-warning)]">Batas yang kamu gambar <strong>bukan batas kavling resmi</strong>. Pakai sertifikat atau hasil ukur untuk angka pasti.</p>
				{#if lot}
					<p class="text-sm" data-testid="lot-area">Luas lahan ±{fmt(lotArea)} m²</p>
					{#if lotArea < AREA_WARN_MIN || lotArea > AREA_WARN_MAX}<p class="text-sm text-[var(--color-warning)]">Luas di luar 30–2.000 m² — periksa lagi ukurannya.</p>{/if}
					{#if shortestEdge < 3}<p class="text-sm text-[var(--color-warning)]">Ada sisi lahan yang lebih pendek dari 3 m.</p>{/if}
				{/if}
			{:else if step === 4}
				<p class="text-sm">Klik sisi lahan di peta atau pilih di bawah. Lahan hook boleh lebih dari satu sisi.</p>
				<div class="grid grid-cols-1 gap-2 sm:grid-cols-2" aria-label="Sisi lahan">
					{#each ringM as _, i}
						<label class="choice flex cursor-pointer items-center gap-2 p-3">
							<input type="checkbox" class="h-4 w-4" checked={frontEdges.includes(i)} onchange={() => toggleEdge(i)} />
							<span>Sisi {i + 1} · {fmt(edgeLength(ringM, i))} m · menghadap {sectorLabel(edgeNormalAzimuth(ringM, i))}</span>
						</label>
					{/each}
				</div>
				{#if edgesSkipped}<p class="text-sm text-[var(--color-warning)]">Dilewati — kami tebak dari jalan OSM terdekat (ditandai tafsiran).</p>{/if}
			{:else if step === 5}
				<p class="text-sm">Lihat aturan setempat di <a class="underline" href="https://gistaru.atrbpn.go.id" target="_blank" rel="noopener noreferrer">GISTARU</a> atau dokumen RDTR/Perda.</p>
				<div class="space-y-3">
					{#each RULES as r}
						<div class="flex flex-wrap items-center gap-3">
							<label class="flex-1 space-y-1"><span class="text-sm font-medium">{r.label}</span>
								<input class="tap w-full rounded-[12px] border border-[#cfcfc6] px-3" type="number" min={r.min} max={r.max} step={r.step}
									disabled={unknown[r.key]} bind:value={rules[r.key]} aria-label={r.label} /></label>
							<label class="tap flex items-center gap-2 pt-5">
								<input type="checkbox" class="h-4 w-4" bind:checked={unknown[r.key]} /> Tidak tahu
							</label>
						</div>
					{/each}
				</div>
				{#if !rulesValid}<p class="text-sm text-[var(--color-error)]">Ada isian di luar batas (KDB 10–100 %, KLB 0,1–10, GSB 0–20 m, lantai 1–4).</p>{/if}
				{#if anyRuleAssumed}<p class="text-sm text-[var(--color-warning)]" data-testid="assumption-note">Kami pakai <strong>asumsi</strong> sementara. Cek aturan setempat (RDTR/Perda) sebelum membangun.</p>{/if}
			{:else if step === 6}
				{#if busy && !doc}<p role="status">Mengambil data sekitar…</p>{/if}
				{#if doc}
					<div class="card space-y-2 p-4" data-testid="site-summary">
						<p>Luas lahan: <strong>{fmt(doc.derived.areaM2.value)} m²</strong>{#if doc.derived.areaM2.dependsOnAssumption} <em class="text-[var(--color-warning)]">(asumsi)</em>{/if}
							<button type="button" class="ml-2 text-sm underline" onclick={() => (step = 3)}>Ubah</button></p>
						<p>Arah hadap: {#if doc.derived.facing.status === 'answered'}<strong>{(doc.derived.facing as any).label}</strong> ({fmt((doc.derived.facing as any).azimuthDeg)}°){#if (doc.derived.facing as any).interpretation} <em class="text-[var(--color-warning)]">(tafsiran)</em>{/if}{:else}belum diketahui{/if}
							<button type="button" class="ml-2 text-sm underline" onclick={() => (step = 4)}>Ubah</button></p>
						<p>Perkiraan luas lantai dasar maksimal: <strong>{fmt(doc.derived.maxFootprintM2.value)} m²</strong>{#if doc.derived.maxFootprintM2.dependsOnAssumption} <em class="text-[var(--color-warning)]">(asumsi)</em>{/if}
							<button type="button" class="ml-2 text-sm underline" onclick={() => (step = 5)}>Ubah</button></p>
						{#if doc.climate.status === 'answered'}<p>Iklim 2025: rata-rata {fmt((doc.climate as any).meanTempC)} °C, hujan {fmt((doc.climate as any).annualRainMm, 0)} mm/tahun.</p>{/if}
						{#if doc.elevation.status === 'answered'}<p>Ketinggian kira-kira {fmt((doc.elevation as any).meters, 0)} m (kasar).</p>{/if}
						{#if roadNote}<p>Sekitar: {roadNote}</p>{/if}
						<p class="text-sm">Risiko bencana ({RISK_LABEL}):
							{#if doc.risk.regional.status === 'answered'}
								{Object.entries((doc.risk.regional as any).levels).map(([k, v]) => `${k} ${v}`).join(', ')} — tingkat bahaya di kabupaten {(doc.risk.regional as any).adminName}, sumber ThinkHazard.
							{:else}tidak tersedia.{/if}
							Lihat peta resmi di <a class="underline" href={RISK_LINK} target="_blank" rel="noopener noreferrer">inarisk.bnpb.go.id</a>.</p>
						<p class="text-xs text-[#4b5058]">Data: {doc.attributions.join(' · ')}</p>
						{#if saved}<p class="text-sm text-[var(--color-accent)]" role="status" data-testid="site-saved">Tersimpan.</p>{/if}
					</div>
					<label class="block space-y-1">
						<span class="text-sm font-medium">Cerita tambahan tentang lahan & lingkungan ({lokasiText.length}/{STORY_MAX})</span>
						<textarea class="card w-full p-3" rows="4" maxlength={STORY_MAX} bind:value={lokasiText}
							placeholder="Ceritakan kebisingan, arah matahari, tetangga, atau akses jalan (opsional)"></textarea>
						<span class="text-xs text-[#4b5058]">{STORY_HINTS.lokasi}</span>
					</label>
				{/if}
			{/if}
			{#if error}<p class="text-sm text-[var(--color-error)]" role="alert">{error}</p>{/if}
			<MapStage bind:this={mapRef} mode={mapMode} {pin} {lot} {frontEdges} {onpin} {ondrawn} onedge={toggleEdge}
				buildable={doc && pin ? doc.derived.buildablePolygonM.value.map((xy) => toLonLat(pin!, xy as [number, number])) : null} />
		</div>
	</WizardShell>
{/if}
