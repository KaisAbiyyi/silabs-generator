# IMPLEMENTATION SUMMARY — SIB-EXP-ONBOARD-001 · WP-06 (Story capture + room dimensions)

| Field | Value |
|---|---|
| Plan | [MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EXP-ONBOARD-001_v1.1](../implementation-plan/MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EXP-ONBOARD-001_v1.1.md) (FROZEN) |
| Handoff | [HANDOFF_PROMPT_2026-12-09_SIB-EXP-ONBOARD-001-WP06-WP10_v1.1](../implementation-plan/HANDOFF_PROMPT_2026-12-09_SIB-EXP-ONBOARD-001-WP06-WP10_v1.1.md) |
| Date | 2026-12-09, Asia/Jakarta |
| WP Status | **done** (PR opened to `main`, awaiting review — not merged) |
| Repo / Branch | `silabs-generator` · `work/exp-onboard-v11/wp-06-story` (base `origin/main` @ `53568ba`, containing `ba856d7`) |
| Commits | `5e25fd5` (implementation + tests) · summary commit on same PR branch |

**Parent objective:** capture the owner's own words across all stages, map-free site facts (`LF`), and exact per-room dimensions (`room-program-v2`), without touching v1 schemas, `designBrief.ts`, `storage.ts::activate`, or WP-10 agent/launch files.

---

## 1. Files Changed

### New files
- `src/lib/onboarding/story.ts` — `STORY_MAX = 2000`, `SOIL_NOTE_MAX = 300`, `STORY_HINTS`, pure helpers `emptyStory`, `entryOf`, `upsertEntry`, `setSiteFacts`, and Indonesian label maps without slugs (`POSITION_LABELS`, `DIRECTION_LABELS`, `SIDE_CONDITION_LABELS`, `NOISE_LABELS`, `STAGE_LABELS`).
- `src/lib/schemas/owner-story-v1.schema.json` — `owner-story-v1` JSON Schema (`additionalProperties: false` everywhere, `text` 1..2000, `soilNote` ≤ 300, C-S1 ranges and `multipleOf: 0.1` for `lotWidthM`/`lotDepthM`).
- `src/lib/schemas/room-program-v2.schema.json` — `room-program-v2` JSON Schema (copy of v1 with `size` adding `'custom'` and optional `dimensionsM: { widthM, depthM }` 1.0–12.0 step 0.1).
- `unit/story.test.ts` — Unit tests **T1**.
- `unit/schemas.test.ts` — Unit tests **T2** (including negative assertions for extra keys and `widthM = 0.5`).
- `tests/story.spec.ts` — Playwright tests **P1** (S0 story saved, LF form saved + `site` skipped, room exact dimensions, `pesan` saved; negative: `Lewati` on S0 stores no entry, `PUT /api/brief/{unknown}/story` returns 404).
- `docs/sibambo-workspace/implementation-summary/IMPLEMENTATION_SUMMARY_2026-12-09_SIB-EXP-ONBOARD-001-WP06_v1.0.md` — this summary.

### Modified files
- `src/lib/schemas/validate.ts` — registered `owner-story-v1` and `room-program-v2`; set `multipleOfPrecision: 6` on `Ajv2020` so decimal `multipleOf: 0.1` validates accurately.
- `src/lib/onboarding/program.ts` — added `RoomDimensions`, `dimensionsM?` on `RoomEntry`, `'custom'` on `RoomEntry.size`, pure `setDimensions(room, d | null)`, skipped `'custom'` in `shrinkSuggestions`, and switched `buildProgram` to `schemaVersion: 'room-program-v2'`.
- `src/lib/onboarding/personas.ts` — handled `r.size === 'custom'` fallback cleanly in `applyOverrides` for `makeRoom`.
- `src/lib/server/storage.ts` — added `story → owner-story.json / owner-story-v1` in `PARTS`, changed `program` schema to `room-program-v2`, and validated `readPart` against `room-program-v1` when reading an existing v1 `room-program.json`. `activate()` untouched.
- `src/routes/+page.svelte` — updated start/resume fallback links from `/tahap-1/A1` to `/tahap-1/S0`.
- `src/routes/tahap-1/[step]/+page.svelte` — added special step `S0` (before `A1`, not in `QUESTIONS`) with title `"Ceritakan rumah impianmu dengan kata-katamu sendiri"`, 8-row textarea, `n/2000` counter, `STORY_HINTS.profil`, and `Lewati`/`Lanjut` buttons (`Lewati` stores no entry).
- `src/routes/tahap-2/+page.svelte` — `L0` offers **Pakai peta** and **Isi tanpa peta**; **Isi tanpa peta** opens screen `LF` with the `siteFacts` form + `lokasi` textarea, saves `story` + `buildSkippedSite()`, and continues to Tahap 3; map path `L6` displays the `lokasi` textarea under the summary card.
- `src/lib/components/RoomCard.svelte` — added **Ukuran pasti** toggle and Lebar/Panjang (m) inputs; disables catalogue size chips while active.
- `src/routes/tahap-3/+page.svelte` — wired `setDimensions` and added the `program` textarea below the room list.
- `src/routes/ringkasan/+page.svelte` — added only the **Pesan untuk arsitek (AI)** textarea saved as stage `pesan` (`start()`, `AGENT_LINE`, and all other logic untouched).
- `unit/program.test.ts` — extended with **T3**.
- `unit/storage.test.ts` — extended with **T4**.
- `unit/personas.test.ts` & `tests/persona.spec.ts` — updated expectations for `S0` entry URL and `room-program-v2`.

---

## 2. Checks Run

All checks ran on branch `work/exp-onboard-v11/wp-06-story` with `TEMP` and `TMP` set to `D:\Project tim\Sibambo\scratch\exp-onboard-v11-tmp\`.

| Check | Scope | Result |
|---|---|---|
| `bun run check` (`svelte-kit sync && svelte-check --tsconfig ./tsconfig.json`) | Full TypeScript + Svelte typecheck | **0 errors, 0 warnings** (exit 0) |
| `bun test ./unit` | All 11 unit test files (U1–U19 + T1–T4) | **102 pass, 0 fail** (542 `expect()` calls) |
| `bunx playwright test` | All 5 E2E specs (E1, E2, E2b, E3, E3-skip, E4, E5, P1, P1-neg) | **10 passed** (25.0s, exit 0) |

Note on test environment: `bun` 1.2.23 could not parse `bun.lock` (`lockfileVersion: 2`), so dependencies were installed via `npm install --no-package-lock` (keeping `bun.lock` untouched). For `bunx playwright test`, local proxy env vars (`http_proxy`/`https_proxy`) were cleared with `NO_PROXY=127.0.0.1,localhost` so Playwright's port-5176 readiness probe talked directly to `127.0.0.1`.

---

## 3. Deviations & Diff-Scope Check

- **Material deviations:** None.
- **Minor implementation notes:**
  - `src/routes/+page.svelte` updated the two `/tahap-1/A1` navigation targets to `/tahap-1/S0` so starting or resuming a fresh brief lands on `S0` before `A1`; no other part of Beranda was changed.
  - `src/lib/schemas/validate.ts` sets `multipleOfPrecision: 6` on `Ajv2020` because without it AJV 8 rejects valid `0.1`-step floats such as `3.3`, `8.1`, and `12.1` due to IEEE-754 modulo error.
- **Diff-scope comparison with §Expected Final Diff:**
  - All v1 schemas (`occupant-profile-v1`, `site-context-v1`, `brief-summary-v1`, `brief-v1`, `brief-active-v1`, `room-program-v1`) are **unchanged**.
  - `designBrief.ts`, `storage.ts::activate`, `agent.ts`, `launchScripts.ts`, `/api/agent/*`, `/siapkan`, `+layout.server.ts`, and `ringkasan/+page.svelte::start()` are **unchanged / absent**.
  - No LLM SDK, database, or new runtime dependency added.

---

## 4. Unverified Claims

- **Manual UI / Indonesian copy review:** Automated tests prove schema validity, pure logic, and full browser flow, while subjective UX/copy review and Notion tracker update (`WP-06 -> Review`) remain for the reviewer/owner.

---

## 5. User Test Card

**Yang berubah.** Onboarding kini menangkap cerita pemilik di setiap tahap, menyediakan pengisian fakta lahan tanpa peta (`Isi tanpa peta`), serta mengizinkan ukuran pasti per ruangan dalam meter.

**Cara menyalakan.**
```powershell
cd D:\Project tim\Sibambo\scratch\worktrees\exp-onboard-v11\wp-06
bun run dev
```
Buka `http://127.0.0.1:5176` lalu tekan **Mulai**.

**Tempat mengetik cerita pemilik:**
1. **Tahap 1 — Langkah pertama (`S0`):** sebelum pertanyaan `A1`, muncul layar **"Ceritakan rumah impianmu dengan kata-katamu sendiri"** dengan textarea 8 baris, penghitung `n/2000`, 3 contoh kalimat, serta tombol **Lewati** (tidak menyimpan entri) dan **Lanjut**.
2. **Tahap 2 — `L6` (jalur peta) atau `LF` (tanpa peta):** textarea cerita tambahan lokasi (`lokasi`).
3. **Tahap 3 — Di bawah daftar ruangan:** textarea **"Cerita tentang program ruang"** (`program`).
4. **Ringkasan — Sebelum tombol `Mulai desain`:** textarea **"Pesan untuk arsitek (AI)"** (`pesan`).

**Yang ditanyakan di `Isi tanpa peta` (`Tahap 2 → L0 → Isi tanpa peta` → layar `LF`):**
- Ukuran lahan: **Lebar lahan (m)** dan **Panjang lahan (m)** (3–100 m, step 0,1)
- **Posisi lahan** (`tengah deretan`, `hook (sudut)`, `tusuk sate`, `ujung gang`)
- **Menghadap** & **Angin dominan dari** (8 arah mata angin)
- **Lebar jalan depan (m)**, **Kondisi samping** (`jalan`, `gang`, `rumah tetangga`, `lahan kosong`), dan **Lebar akses samping (m)**
- **Tingkat kebisingan** (`rendah`, `sedang`, `tinggi`)
- **Suhu siang min / maks (°C)** (15–45 °C)
- **Catatan kondisi tanah** (maks 300 karakter) + textarea **Cerita tentang lokasi & lingkungan**
- Menyimpan `owner-story.json` dan menulis `site-context.json` berstatus `skipped` lalu lanjut ke Tahap 3.

**Tempat mengatur ukuran pasti ruangan (`Tahap 3`):**
- Pada setiap kartu ruangan (`RoomCard`) yang dipilih (`count > 0`), centang **Ukuran pasti**.
- Chip ukuran (`S` / `M` / `L`) langsung dinonaktifkan, lalu muncul input **Lebar (m)** dan **Panjang (m)** (1,0–12,0 m, step 0,1). Luas dihitung otomatis (`Math.round(w * d * 10) / 10`) dan disimpan sebagai `size: "custom"` di `room-program.json` (`room-program-v2`).

**Cara melapor.** Catat `briefId` yang aktif lalu periksa file `owner-story.json` dan `room-program.json` di folder brief untuk memastikan cerita, `siteFacts`, dan `dimensionsM` tersimpan sesuai input.
