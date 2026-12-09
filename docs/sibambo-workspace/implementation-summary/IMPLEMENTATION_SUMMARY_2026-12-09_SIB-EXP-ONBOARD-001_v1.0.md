# IMPLEMENTATION SUMMARY — SIB-EXP-ONBOARD-001 v1.0 · SILABS onboarding + read_brief

| Field | Value |
|---|---|
| Plan | [MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EXP-ONBOARD-001_v1.0](../implementation-plan/MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EXP-ONBOARD-001_v1.0.md) (FROZEN) |
| Review | none (optional; not invoked) |
| Date | 2026-12-09, Asia/Jakarta |
| Implementer | Claude Opus 5.5 (`claude-opus-5-5`), Claude Code desktop. No subagents. No LLM client was run as evidence. |
| Supersedes | — |

**Parent objective:** an owner tells the house story in a local web app; any local agent (Claude Code, Codex, Antigravity) reads the confirmed brief through MCP and designs from it in the Editor.
**Current phase:** prototype v1.0 implemented (WP1–WP8); manual gates M1–M4 open.
**Next user-visible deliverable:** owner runs M1–M4; done = M1 quick path ≤ 4 min and understandable, M2 each agent calls `read_brief` and mentions assumptions/risk labels.

## 1. Work package status

| WP | Status | Evidence |
|---|---|---|
| WP1 scaffold, schemas, storage, API | done | U1–U4 green; CP1 |
| WP2 stage 1 wizard | done | U5–U7, E1 (+ negative) green |
| WP3 stage 3 room program | done | U8–U12, E3 (+ site skipped) green; CP2 |
| WP4 probes P1–P3 | done | receipt `D:\projects\sibambo\outputs\silabs-probes\2026-12-09\README.md`; CP3 |
| WP5 stage 2 map + site context | done | U13–U17, E2 (+ skip) green |
| WP6 summary, personas, README | done | U18, U19, E4, E5 green; CP4 |
| WP7 Builder `read_brief` | done | B-T1..B-T6 green; full suite 840 OK; PR #103 |
| WP8 Editor launcher + guide test | done | L-T1..L-T4 green against WP7; `bun run check`; PR #43 |
| CP5 scripted MCP client | done | `D:\projects\sibambo\outputs\exp-onboard-cp5\2026-12-09\cp5-receipt.json` |

## 2. Repositories, commits, PRs

**silabs-generator** (`D:\projects\sibambo\silabs-generator`, remote empty at clone → S1 OK), pushed to `main` (fast-forward, first push), tip `ba856d7`:
`357b214` WP1 · `cf20ba3` WP2+WP3 · `e8512e5` WP4 · `4d4aa7c` WP5 · `ba856d7` WP6. 92 tracked files.

**sibambo-bomc-builder**, worktree `D:\projects\sibambo\scratch\worktrees\exp-onboard-001\builder`, branch `work/exp-onboard-001/wp7` off `work/se-05/full-sync-20261113` @ `01e243f` (unchanged at fetch → S6 OK). Files: new `service/brief_reader.py`, `service/guide/addon/brief.md`, `tests/test_brief_reader.py`; edited `service/addon_tools.py`, `service/errors.py`, `service/local_demo.py`, `service/guide/addon/index.md`, `service/guide/addon/errors.md`, `tests/test_addon_guide.py`, `tests/test_addon_protocol.py`, `tests/test_local_demo.py`. `stdio_bridge.py` unchanged (C-B4: verified by B-T6). Commit `0758d4d`, PR https://github.com/KaisAbiyyi/sibambo-bomc-builder/pull/103 (not merged). The base moved to `ff22d61` during the work (`04f0c4e`, `service/guide/addon/openings.md` only); it does not overlap WP7 files, so S6 was not triggered; GitHub may show the branch as behind by one commit.

**sibambo-editor**, worktree `D:\projects\sibambo\scratch\worktrees\exp-onboard-001\editor`, branch `work/exp-onboard-001/wp8` off `work/se-05/full-sync-20261113` @ `7de8e5c`, commit `4bbcf5e`, PR https://github.com/KaisAbiyyi/sibambo-editor/pull/43 (not merged). Files: `tooling/local-demo/{lib.mjs,launch.mjs,README.md}`, `apps/editor/unit/guide/guide-examples.test.ts`, `apps/editor/unit/launcher/launcher-cp11.test.ts`, new `apps/editor/unit/launcher/brief-root.test.ts`.

Workspace-local (not in a repo): `.claude/launch.json` entry `silabs-generator`; scripts in `scratch/exp-onboard/scripts/` (`probe.py`, `overpass_retry.py`, `cp5_read_brief.py`).

## 3. Checks run (all with TEMP/TMP = `D:\projects\sibambo\scratch\exp-onboard`)

| Check | Result |
|---|---|
| silabs `bun test ./unit` (U1–U19) | 85 pass, 0 fail |
| silabs `bun run check` | 0 errors, 0 warnings |
| silabs Playwright (E1, E1-neg, E2, E2b, E3, E3-skip, E4, E5), offline fixtures + mocked tiles | 8/8 pass. E2 asserts no browser request to any host except 127.0.0.1 and the mocked tile host |
| Builder baseline before edits `python -m unittest discover -s tests` | 833 tests OK (6 skipped) |
| Builder targeted (brief_reader, addon_guide, addon_protocol, local_demo) | all OK, none skipped in test_brief_reader |
| Builder full suite after WP7 | 840 tests OK (6 skipped), 727 s |
| Editor `bun test ./apps/editor/unit/launcher ./apps/editor/unit/guide` with `SIBAMBO_BUILDER_ROOT` = WP7 worktree | 38 pass, 0 fail |
| Editor `bun run check` | 0 errors, 0 warnings |
| CP5: official MCP stdio client (no LLM) → WP7 `stdio_bridge`, `SIBAMBO_BRIEF_ROOT` = E4 brief root, no relay/Editor running | 11 tools incl. `read_brief`; index lists 5 parts present for `b-20261209-150817-f088`; profile/site/program/summary return their schemaVersion with `dataClass: dummy`; snapshot returns `image` + `text` content (34 937 bytes PNG) |

Limits: Playwright uses recorded/synthetic fixtures and blank tiles, so live OSM/Nominatim/Overpass behaviour and real map appearance are not proven (M4, M3). The launcher itself was not started (only `--help`).

## 4. Probe results (WP4)

| Probe | Result | Effect |
|---|---|---|
| P1 ThinkHazard | PASS (Sleman code 17985, 11 hazard levels) | `sources.json.thinkhazard = true` |
| P2 InaRISK | FAIL (TCP connect timeout on all 4 requests) | `inarisk = false`; risk.point stays `not-fetched`; no substitute (S4) |
| P3 Open-Meteo archive | PASS (365 daily values) | `openMeteoArchive = true` |

Raw responses: `D:\projects\sibambo\outputs\silabs-probes\2026-12-09\`.

## 5. Deviations and interpretations

Material (recorded, not hidden):
1. **Overpass offline fixture is synthetic.** Recording hit HTTP 502 "server at capacity" twice; stopped retrying per one-query-per-site policy. `nominatim-reverse.json` is also synthetic (county Sleman). Both files say so. Live Overpass mapping is unverified until M4.
2. **No prefetch control in MapLibre 5.** `prefetchZoomDelta` no longer exists in MapLibre 5; the app adds no prefetch logic. Invariant still holds (no extra tile requests initiated by our code), but it cannot be "switched off" explicitly.
3. **`SummaryItem.svelte` not created** (C-APP lists it); the item card is inline in `ringkasan/+page.svelte`.
4. **Extra files outside the C-APP layout:** `src/lib/onboarding/meta.ts` (app name/version, Jakarta timestamps), `src/lib/server/http.ts` (StorageError → JSON), `src/lib/client/draft.svelte.ts` (sessionStorage draft + fetch helper), `src/hooks.server.ts` (required by C-STO), `src/app.d.ts`, `src/routes/+layout.svelte`, `unit/helpers.ts`, `tests/helpers.ts`. No LLM SDK, auth, database or Editor import.
5. **Editor `launcher-cp11.test.ts` edited** (not only a client-list literal): 4 tests called `syncPlayground` without the new mandatory `briefRoot` and T-D3 pins `defaultLocalDemoPaths`. Edits: pass `briefRoot`, expect `SIBAMBO_BRIEF_ROOT` and `briefRoot`. The file is a launcher test pinning the playground file list (Change Surface), so S3 was judged not to apply.
6. **Optional global `claude mcp add` line in the launcher banner** also carries `-e SIBAMBO_BRIEF_ROOT` (D4: every client registration gets the brief root). Not spelled out in C-E2.

Interpretations of under-specified points:
- Boolean signals are emitted only when true.
- Bedroom pre-fill uses size M, bath S; `ruang-hobi` has no catalogue room, so that special space adds nothing.
- Priority → excluded rooms for shrink suggestions: bedroom/living/kitchen kinds by kind; `ruang-kerja`, carports and teras for the non-kind priorities.
- Snapshot = map fitted to the lot, centre square crop scaled to 1024×1024, with drawn north arrow, scale bar and OSM attribution.
- The E1 pair image is shown again in the extra phase.
- Presets pre-select edge 0 (north) as the front edge, which the user can change on L4.
- Terra Draw's own polygon is cleared after the drawing step so the front edge colour stays visible; the lot layer owns the display.
- Test infrastructure: `optimizeDeps.include` for the map stack and an `html[data-hydrated]` marker so Playwright waits for hydration.

## 6. Diff-scope comparison with §Expected Final Diff

- silabs-generator: 92 files (plan ≈ 60–90; extra = fixtures/helpers in §5.4). No scope-drift items.
- Builder: matches (1 module, 1 topic, 1 test file, small edits in the listed files). Three existing test files edited (plan text says two, but WP7 step 2 names three). No edits to `bridge.py`, `agent_relay.py`, `tools.py`, `mcp_http.py`, `core/**`.
- Editor: only `tooling/local-demo/**`, the guide test and launcher tests. Nothing under `apps/editor/src/**`.

## 7. Unverified claims

- Quick path ≤ 4 min and screen clarity (M1); visual quality and illustrations (M3).
- Live third-party behaviour: Nominatim results, Overpass mapping with real data, ThinkHazard admin match for other kabupaten, rate limits in normal use (M4).
- Agents actually calling `read_brief` and honouring labels in Claude Code, Codex, Antigravity (M2). Antigravity's pick-up of `.agents/mcp_config.json` is per the documented format only.
- Snapshot with real OSM tiles (CORS) — proven only with mocked tiles carrying `Access-Control-Allow-Origin: *`.

## 8. User Test Card

**Yang berubah.** Aplikasi onboarding baru `silabs-generator` (Cerita Rumahmu → Di Mana Rumahmu? → Ruang Apa Saja? → Ringkasan) yang menyimpan brief di `D:\projects\sibambo\outputs\silabs-briefs`. Tool MCP baru `read_brief` di add-on Builder (branch `work/exp-onboard-001/wp7`). Launcher Editor mendaftarkan Antigravity dan meneruskan folder brief ke semua agent (branch `work/exp-onboard-001/wp8`).

**Cara menyalakan.**
1. Onboarding:
   ```powershell
   cd D:\projects\sibambo\silabs-generator; bun install; bun run dev
   ```
   buka `http://127.0.0.1:5176`.
2. Launcher Editor dengan Builder WP7 (PR belum di-merge, jadi tunjuk worktree-nya):
   ```powershell
   cd D:\projects\sibambo\scratch\worktrees\exp-onboard-001\editor; node tooling/local-demo/launch.mjs --builder D:\projects\sibambo\scratch\worktrees\exp-onboard-001\builder
   ```
   Banner menampilkan `Brief SILABS: D:\projects\sibambo\outputs\silabs-briefs`.
3. Buka agent dari `D:\projects\sibambo\playground` (Claude Code: `claude`; Codex: salin `codex-mcp.toml.txt`; Antigravity: buka folder playground sebagai workspace, setujui server `sibambo`).

**Yang dilihat.**
- M1: jalur cepat dengan tempat yang kamu kenal, catat waktu dengan stopwatch, tekan **Mulai desain**; folder brief dan `active.json` muncul.
- M2: di tiap agent minta "baca brief dan usulkan denah"; perhatikan apakah ia memanggil `read_brief`, menyebut asumsi (KDB/GSB) dan label risiko *indikatif*.
- M3: tampilan semua tahap dan enam ilustrasi pasangan gambar.
- M4: dua lokasi dengan data langsung: pencarian (Enter), gambar lahan, ringkasan lokasi; tidak ada pesan pembatasan.

**Ide (tidak mengikat).** Persona `demo-lewati-semua`; lahan hook dua sisi jalan; KDB kecil supaya program ruang kelebihan lalu "Coba 2 lantai".

**Cara lapor.** Brief id (`b-…`, di panel akhir dan beranda) + session id dari `D:\projects\sibambo\outputs\mcp-sessions\` (`node tooling/local-demo/sessions.mjs list`).

## 9. Next action

1. Owner runs M1–M4 (User Test Card above) and reports brief id + session id.
2. Owner reviews and merges Builder PR #103 first, then Editor PR #43. The Editor guide test depends on the Builder branch.
3. If M1 or M2 fails, a REVIEW or a new PLAN version decides fixes; IMPLEMENT does not redesign.
