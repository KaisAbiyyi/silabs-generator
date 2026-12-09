# MASTER IMPLEMENTATION PLAN — SIB-EXP-ONBOARD-001 v1.1 · Brief yang bercerita, tombol Execute ke Claude Code, UI baru · plus penyelarasan track Editor (Neon, Jarwo)

| Field | Value |
|---|---|
| ID | **SIB-EXP-ONBOARD-001** |
| Version | **1.1** |
| Date | 2026-12-09 16:50, Asia/Jakarta |
| Author | Claude Opus 5.5 (`claude-opus-5-5`), Claude Code desktop, owner Kais. Eligible: named in workspace `AGENTS.md` PLAN author list. No subagents. |
| Status | **FROZEN — SAFE FOR LOWER-CAPABILITY EXECUTION** for WP-05…WP-10 and WP-12. **WP-11 (UI rebuild): NOT SAFE FOR LOWER-CAPABILITY DELEGATION** (visual judgement, see WP6). Editor track WP-01…E4 is an alignment schedule; its technical contracts live in their own plans. |
| Scope | `silabs-generator` (story capture, design-brief compiler, setup + Execute, UI); Builder `sibambo-bomc-builder` (`read_brief` parts, guide topic `design-process`, local-call log); Editor `sibambo-editor` `tooling/local-demo/**` + guide test only. Editor track schedule for Neon and Jarwo. |
| Supersedes | [v1.0](MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EXP-ONBOARD-001_v1.0.md) (all v1.0 contracts stay valid unless this file changes them) |
| Review | [IMPLEMENTATION_REVIEW_2026-12-09_SIB-EXP-ONBOARD-001_v1.0](../implementation-review/IMPLEMENTATION_REVIEW_2026-12-09_SIB-EXP-ONBOARD-001_v1.0.md) — findings F1–F4, N1–N5 |
| Owner decisions used | **2026-12-09 (Kais): this track — the former "Experimental" Builder/onboarding product — is now the MAIN project, no longer experimental. All new work packages are named `WP-*` (WP-01…WP-12), distinct from the older SE-xx, XB-xx and SIB-MCP-MODELING WP0–WP12 ids.** Also 2026-12-09 (Kais): a plain prompt beating the system is unacceptable; copy-paste is unacceptable; **Execute** must start Claude Code directly; a Claude Code setup step comes first; UI must be rebuilt; Neon does the Editor; work is split for several people; align with Jarwo. Earlier v1.0 decisions (local demo, dummy data, no LLM inside the app) still hold. |

**Revision history**
- v1.0 (2026-12-09 12:30): first plan.
- v1.1 (2026-12-09 16:50; WP ids renamed to WP-01…WP-12 and main-project decision added 17:20): after owner test — story capture + design brief + `design-process` guide (F1), setup + Execute (F2), UI rebuild (F3), local-call log (F4), Editor-track schedule.

---

## Objective and User-Visible Definition of Done

**Intent.** The owner opens one web page, follows it, and ends with Claude Code designing a house in the Editor that clearly answers their story — with no terminal typing and no copy-paste.

**Done when (observable):**
1. Beranda shows step **0 · Siapkan Claude Code** with a 4-row checklist (terpasang · login · Editor menyala · Sibambo terhubung). Each red row has one button that fixes it or opens the console that fixes it; **Periksa lagi** re-checks.
2. Every stage starts with **"Ceritakan dengan kata-katamu sendiri"** (optional textarea). The location stage can be done **without the map** through a short site-facts form. Each room can take exact width × depth.
3. **Mulai desain** saves, compiles one readable `design-brief.md`, activates the brief and, when the checklist is green, opens a new console window where Claude Code starts in the playground with a fixed first message. The page then says "Claude Code sedang bekerja" and links the Editor.
4. In that session the agent's first tool calls are `read_brief('narrative')` and `read_guide('design-process')`, visible in `<runRoot>/local-calls/<date>.jsonl`.
5. Owner gate ONB-M1: with the **Cibodas case** (owner's own text), the system result is judged by the owner as *at least as creative and as responsive* as the plain prompt (image 2 of the review).
6. Owner gate ONB-M2: the new UI is accepted.

**Not in this plan:** Execute for Codex/Antigravity (copy fallback stays), streaming the agent's output into the web page, any LLM call by the app, cost/RAB, deployment, Editor geometry changes (Editor track).

---

## Current-State Findings

Inspected 2026-12-09: silabs-generator `main` @ `ba856d7`; Builder WP7 branch `work/exp-onboard-001/wp7` @ `0758d4d` (PR #103 open); Editor WP8 branch `work/exp-onboard-001/wp8` @ `4bbcf5e` (PR #43 open); Editor SE-05 tip `8b5ad81`, Builder SE-05 tip `ff22d61`.

1. **Brief parts** (`silabs-generator/src/lib/server/storage.ts::PARTS`): `profile`, `site`, `program`, `summary` (+ snapshot PNG). Schemas in `src/lib/schemas/*.schema.json`, `additionalProperties:false`. No free narrative except stage-1 row **F3** (`questions.ts`, `F3_MAX = 500`, full path only).
2. **Skipped site** = `buildSkippedSite()` in `site.ts` → `{schemaVersion, siteId, dataClass, status:'skipped'}`; nothing else.
3. **Rooms** (`program.ts::RoomEntry`, `room-program-v1` schema): `size` ∈ S/M/L, `areaM2` from `CATALOGUE`; no dimensions field. Floors control default `1` (`tahap-3/+page.svelte` line 22).
4. **Ringkasan** (`src/routes/ringkasan/+page.svelte`): `AGENT_LINE` copy text (line 9), `start()` saves summary and `POST /api/brief/{id}/activate` (line 54), **Salin kalimat** button (line 120). `summary.ts::buildSummary` emits one item per signal.
5. **Builder** `service/brief_reader.py::PARTS` maps part → (file, schemaVersion) with exact schemaVersion match; `addon_tools.py::INSTRUCTIONS_ADDON` contains "If the owner prepared a design brief, call read_brief() first and follow read_guide('brief')."; guide `brief.md` §Next goes straight to `edit_model`. Tests pin tool count, topic list, instructions text, size limits (`tests/test_addon_guide.py`), and the Editor test `apps/editor/unit/guide/guide-examples.test.ts` pins the same topic list.
6. **Recording:** `service/recorder.py::Recorder` is used by `agent_relay.py::_record` (service process). `read_guide`/`read_brief` run in the stdio process and are never recorded.
7. **Launcher** `tooling/local-demo/lib.mjs::syncPlayground` writes `.mcp.json` (Claude), `codex-mcp.toml.txt`, `.agents/mcp_config.json`; ports `PORTS = { service: 8765, editor: 5175 }` (`launch.mjs`); launcher writes `<runRoot>/manifest.json` while running (renamed to `manifest.last.json` on stop by `cleanupDiscoveryOnStop`).
8. **Claude Code CLI** on owner machine: v2.1.340, `C:\Users\<owner>\.local\bin\claude`; supports positional `[prompt]` (interactive session with a first message) and `claude auth status|login`.
9. **Editor track:** Neon's SIB-EDITOR-DETAIL-001 WP1+WP2 merged into SE-05 (Editor `8b5ad81`, Builder `ff22d61`) before owner gates M1/M2. Jarwo: branch `fix/wp12-o4-exterior-wall-selection` (no PR; touches `arch/perception.ts`, `authoring/model-tools.ts`, golden `t-p2-elements.txt`, new test) and PR #41 `fix/se05-addon-auto-reconnect` (draft). Both 3 commits behind SE-05.

## Root Cause / Gap

See review §2: (1) the brief drops the owner's story; (2) the guide makes the agent comply instead of design; (3) room sizes are fixed buckets; (4) no site context without the map; (5) hand-off is manual; (6) UI is a plain form; (7) local calls are unauditable.

---

## Locked Architecture Decisions

| # | Decision | Rejected alternative |
|---|---|---|
| D1 | New brief part **`story`** = file `owner-story.json`, schema **`owner-story-v1`**. Holds the owner's verbatim texts and the map-free site facts. `site-context-v1` and `occupant-profile-v1` are **unchanged**. | Adding fields to v1 schemas (breaks Builder exact-version check). |
| D2 | Rooms with exact dimensions use **`room-program-v2`** = v1 + optional per-room `dimensionsM: {widthM, depthM}` (each 1.0–12.0, step 0.1) and `size` enum + `'custom'`. When `dimensionsM` is set, `size = 'custom'` and `areaM2 = round1(widthM × depthM)`. The app writes **only v2** from now on; Builder accepts v1 and v2. | Free m² input; keeping v1. |
| D3 | The app compiles **`design-brief.md`** (UTF-8 Markdown, ≤ 64 KiB) with a **pure, deterministic** function `compileDesignBrief(...)` (no LLM, no network, no clock: the timestamp is an argument). It is written inside **activate**, before `active.json`. | LLM summarisation; compiling in Builder. |
| D4 | Builder `read_brief` gains parts **`narrative`** (the Markdown, returned as text) and **`story`**. The guidance tells agents to read `narrative` first; the JSON parts stay for detail. | Replacing JSON parts. |
| D5 | New Builder guide topic **`design-process`** (no ```` ```json example:```` blocks), and `INSTRUCTIONS_ADDON` sentence becomes: ` If the owner prepared a design brief, call read_brief('narrative') first, then follow read_guide('design-process').` | Editing `recipes`/`quickstart`. |
| D6 | **Execute = Claude Code only.** The app's server starts it with Node `child_process.spawn('cmd.exe', ['/k', scriptPath], { cwd: playground, detached: true, stdio: 'ignore', windowsHide: false }).unref()`. On Windows `detached:true` gives the child its own visible console. `scriptPath` is a `.cmd` file the server writes from validated values only. Non-Windows: `/api/agent/launch` answers 501 with the copy fallback. | `wt.exe`; `start` with titles; headless `claude -p`; streaming into the page; running Claude inside the app process. |
| D7 | First message (fixed ASCII, no user text): `Baca brief SILABS dengan read_brief('narrative'), lalu ikuti read_guide('design-process') sampai rumahnya selesai di Editor Sibambo.` No `--append-system-prompt*`, no `--permission-mode` flag. | Putting brief content in the command line. |
| D8 | **"Nyalakan Editor"** starts the existing launcher the same way (D6) via `start-editor.cmd`: `node tooling\local-demo\launch.mjs --brief-root "<briefRoot>"` with cwd = Editor root. The app never re-implements the launcher. | Spawning Builder/Editor processes directly. |
| D9 | Launcher additionally writes `<playground>/.claude/settings.json` = `{"enabledMcpjsonServers":["sibambo"],"permissions":{"allow":["mcp__sibambo"]}}` so the owner is not asked per tool. Flag `--no-agent-permissions` skips it. Existing file: if it parses as JSON, merge these two keys (array union) and keep everything else; if it does not parse, leave it untouched and print a warning. | Global user settings; `--dangerously-skip-permissions`. |
| D10 | Agent-control API (`/api/agent/*`) accepts only `POST` with header `x-silabs-token` equal to a per-process random token (32 hex, `crypto.randomBytes(16)`) delivered by `+layout.server.ts` `load`, **and** `Origin` ∈ {`http://127.0.0.1:5176`, `http://localhost:5176`}. Otherwise 403. | No token; GET endpoints that spawn. |
| D11 | Paths used in `.cmd` files must match `^[A-Za-z]:\\[^"%^&|<>!\r\n]*$`; otherwise the action answers 422 "Path folder mengandung karakter yang tidak didukung" and spawns nothing. `briefId` must match `BRIEF_ID`. | Escaping. |
| D12 | Local add-on calls are logged by the **stdio process** to `<SIBAMBO_LOCAL_RUN_ROOT>/local-calls/<YYYY-MM-DD>.jsonl` (Asia/Jakarta date), one line `{t, slot, pid, tool, args, ok, bytes}`; never the returned content; write errors are swallowed. | Relaying to the service recorder. |
| D13 | Ringkasan rates **sections of the design brief**, not individual signals (one rating per section; `brief-summary-v1` unchanged, `itemId = 'sec-<n>'`). | 30 per-signal cards. |
| D14 | Fixed comparison case **`demo-cibodas`** persona = the owner's Cibodas text (review F1) split into stage stories + site facts + program. | Ad-hoc test cases. |

---

## Data and Control Flow

```
Beranda ─► /siapkan (checklist via /api/agent/status) ─ fix buttons ─► /api/agent/login | /api/agent/start-editor
Tahap 1/2/3 ─► PUT /api/brief/{id}/story (each stage's own text + site facts) and the v1.0 parts (program now v2)
Ringkasan (sections of the compiled preview) ─► PUT summary ─► POST /api/brief/{id}/activate
      activate: read parts → compileDesignBrief → write design-brief.md (atomic) → write active.json
   ─► POST /api/agent/launch {briefId} ─► write <briefRoot>/.launch/run-claude-<id>.cmd ─► spawn console
Console: cd playground → claude "<D7 message>"  (.mcp.json + .claude/settings.json from launcher)
Agent ─stdio─► read_brief('narrative') / read_guide('design-process')  [logged to local-calls]
      ─► describe_scene / edit_model / model_ops / check_model / get_floor_plan  [service recorder, unchanged]
```

---

## Change Surface

**Must change**
- `silabs-generator`: `src/lib/onboarding/{story.ts (new), designBrief.ts (new), program.ts, summary.ts, personas.ts}`, `src/lib/schemas/{owner-story-v1 (new), room-program-v2 (new)}.schema.json`, `validate.ts`, `src/lib/server/{storage.ts, agent.ts (new), launchScripts.ts (new)}`, routes `tahap-1/[step]`, `tahap-2`, `tahap-3`, `ringkasan`, `+page.svelte`, `+layout.svelte`, new `+layout.server.ts`, new `siapkan/+page.svelte`, new `api/agent/{status,login,start-editor,launch}/+server.ts`, `fixtures/personas/demo-cibodas.json` (new), unit + Playwright tests, README.
- Builder: `service/brief_reader.py`, `service/addon_tools.py`, `service/stdio_bridge.py` (only to pass the log hook if needed, see C-B3), new `service/local_calls.py`, `service/guide/addon/{index.md, brief.md, design-process.md (new)}`, tests `test_brief_reader.py`, `test_addon_guide.py`, new `test_local_calls.py`.
- Editor: `tooling/local-demo/{lib.mjs, launch.mjs, README.md}`, `apps/editor/unit/guide/guide-examples.test.ts` (TOPICS), launcher tests under `apps/editor/unit/launcher/`.

**Must not change:** Editor `apps/editor/src/**`; Builder relay/service write paths (`bridge.py`, `agent_relay.py`, `recorder.py`, `tools.py`, `mcp_http.py`, `owner_mcp.py`); the nine Editor tools; v1 schemas `occupant-profile-v1`, `site-context-v1`, `brief-summary-v1`, `brief-v1`, `brief-active-v1`; guide topics other than `index`, `brief`, new `design-process`.

**Read-only:** review, v1.0 plan, research docs, Neon's evidence receipts.

---

## Implementation Contracts

### C-S1 · `owner-story-v1` (`src/lib/onboarding/story.ts`, schema)

```
{ schemaVersion: 'owner-story-v1', briefId, dataClass: 'dummy',
  entries: [ { stage: 'profil'|'lokasi'|'program'|'pesan', text: string(1..2000) } ],   // at most one per stage
  siteFacts: { status: 'answered'|'skipped',
     lotWidthM?, lotDepthM? (3–100, step 0.1),
     position?: 'tengah'|'hook'|'tusuk-sate'|'ujung-gang',
     facing?: 'utara'|'timur-laut'|'timur'|'tenggara'|'selatan'|'barat-daya'|'barat'|'barat-laut',
     frontRoadWidthM? (0.5–30), sideCondition?: 'jalan'|'gang'|'rumah-tetangga'|'lahan-kosong', sideWidthM? (0.5–30),
     noise?: 'rendah'|'sedang'|'tinggi', windFrom?: (same 8 values as facing),
     dayTempC?: {min,max} (15–45), soilNote?: string(≤300) },
  provenance: { app, version, updatedAt } }
```
- `story.ts` exports `STORY_MAX = 2000`, `emptyStory(briefId)`, `upsertEntry(story, stage, text)` (empty/whitespace text removes the entry), `setSiteFacts(story, facts)`. Pure.
- Every field of `siteFacts` is optional; absent = not known. `status:'skipped'` means the owner pressed *Lewati*.

### C-S2 · Story screens (routes)

- **Tahap 1:** new first step `S0` before `A1` (add `'S0'` to the path functions as the first element of both quick and full paths in `questions.ts::quickPath`/`extraPath` callers — do **not** add S0 to `QUESTIONS`/the 19-row catalogue; it is handled in `tahap-1/[step]/+page.svelte` as a special step). Title "Ceritakan rumah impianmu dengan kata-katamu sendiri", textarea 8 rows, counter `n/2000`, helper text with 3 example sentences (fixed copy in `story.ts::STORY_HINTS.profil`), buttons Lewati / Lanjut. Saves `entries[stage='profil']`.
- **Tahap 2:** L0 gets two choices: **Pakai peta** (existing L1…) and **Isi tanpa peta** → screen `LF` with the `siteFacts` form + the `lokasi` textarea → saves story, writes `buildSkippedSite()` for `site` (unchanged), continues to tahap 3. When the map path is used, L6 shows the `lokasi` textarea below the summary card.
- **Tahap 3:** each `RoomCard` gets a toggle **Ukuran pasti** → two number inputs lebar/panjang (m); on → `dimensionsM` set, size chips disabled. Below the list: `program` textarea.
- **Ringkasan:** last textarea **Pesan untuk arsitek (AI)** → `entries[stage='pesan']`.
- Story writes: `PUT /api/brief/{id}/story` (new part, same atomic write and validation as other parts).

### C-S3 · `room-program-v2` and `program.ts`

- `RoomEntry` gains optional `dimensionsM?: {widthM: number; depthM: number}`; `Size` type gains `'custom'` **only in `RoomEntry.size`** (catalogue sizes stay S/M/L).
- New pure `setDimensions(room, d | null)`: `d` → `{...room, size:'custom', areaM2: Math.round(d.widthM*d.depthM*10)/10, dimensionsM: d, source:'user'}`; `null` → back to size `'M'` (or the first defined size) via `makeRoom` values, `source:'user'`, no `dimensionsM`.
- `buildProgram` returns `schemaVersion: 'room-program-v2'`. Budget/warnings use `areaM2` (unchanged logic).
- `storage.ts::PARTS.program.schema = 'room-program-v2'`; reading an old v1 file for display is allowed (validate against v1 if `schemaVersion === 'room-program-v1'`).

### C-S4 · `compileDesignBrief` (`src/lib/onboarding/designBrief.ts`)

Signature `compileDesignBrief({ briefId, profile, site, program, story, summary, compiledAt }): string`. All inputs may be `null`. Output sections **in this order, headings exact**:

```
# Brief desain — {title}
_Data contoh (prototype) · dibuat {compiledAt} · brief {briefId}_

## 1. Cerita pemilik (kata-kata asli)
## 2. Suasana yang diinginkan
## 3. Penghuni dan keseharian
## 4. Tapak dan lingkungan
## 5. Program ruang
## 6. Hubungan antar ruang
## 7. Batasan yang wajib dipenuhi
## 8. Koreksi dari pemilik
## 9. Belum diketahui dan asumsi
```
Rules:
- `title` = first sentence (split on `.`/`!`/`?`/newline) of the `profil` entry truncated to 60 chars with `…`; else `Rumah untuk {N} orang` from household; else `Rumah baru`.
- §1: one sub-block per entry in order profil, lokasi, program, pesan: `**{Label}:**` then each line of the text prefixed with `> ` (verbatim; only `\r` removed). Labels: Tentang rumah · Tentang lahan · Tentang ruang · Pesan untuk arsitek. No entries → `_Pemilik tidak menulis cerita._`.
- §2: `- {summaryText}` for signals `atmosphereWords, prospectVsRefuge, openingPreference, ceilingPreference, coolingPreference, openness, privacyGradient, quietZones, viewPreference` when present.
- §3: signals `household, futureChanges, growthStrategy, daytimeOccupancy, needsWorkRoom, kitchenMode, diningMode, socialHeart, needsFormalLiving, needsGuestRoom, hostsLargeGatherings, specialSpaces, priorities, projectGoal`.
- §4: if `site.status` is answered → lines for area, facing (sector label + degrees), max footprint (+ `(asumsi)` when `dependsOnAssumption`), front edges, roads/noise/green/water from surroundings, climate, risk line (existing `riskLine`), sun note "Matahari sore paling panas di sisi {hottest edge sector}". Else if `story.siteFacts.status === 'answered'` → one bullet per present field with fixed Indonesian templates (e.g. `- Ukuran lahan {w} × {d} m ({w*d} m²)`, `- Posisi: hook (sudut)`, `- Menghadap {facing}`, `- Jalan depan selebar {x} m`, `- Samping: {sideCondition} selebar {x} m`, `- Kebisingan: {noise}`, `- Angin dominan dari {windFrom}`, `- Suhu siang {min}–{max} °C`, `- Tanah: {soilNote}`). Else `_Lahan belum diketahui._`.
- §5: Markdown table `| Ruang | Jumlah | Ukuran | Lantai | Catatan |`; Ukuran = `{w} × {d} m ({area} m²)` when `dimensionsM`, else `{area} m² (usulan {size})`; Lantai = `1` or `bebas`; Catatan = atmosphere chips joined by `, `. Then lines: jumlah lantai, total interior/sirkulasi/total, budget status sentence.
- §6: `- {roomA} — {roomB}: {LEVEL_LABEL}` for adjacency with `confirmed: true`.
- §7: hard constraints in words; none → `_Tidak ada._`.
- §8: summary items rated `fix` (with correction text verbatim, `> `) or `wrong`; none → `_Tidak ada koreksi._`.
- §9: every `skipped`/`unknown` field and every assumption, one bullet each; plus `Risiko bencana: indikatif, bukan kajian risiko resmi` when a risk line exists.
- Never print `undefined`, `null`, `NaN`, `[object Object]`, or a raw option slug (use the label maps in `questions.ts`/`story.ts`). Output ends with exactly one `\n`. > 64 KiB → truncate §1 texts (story) from the end of each entry until it fits, appending `…`.

### C-S5 · Activate (`storage.ts::activate`)

After the existing presence checks and **before** writing `active.json`: read all parts (null when missing), `md = compileDesignBrief({..., compiledAt: jakartaIso(now)})`, write `design-brief.md` atomically (`.tmp` + rename), size check ≤ 64 KiB. Any error → throw, `active.json` not written. `readPart` gains `'story'`; a new `readNarrative(root,id)` returns the string or null.

### C-A1 · `src/lib/server/agent.ts` (status)

- `resolveClaude()`: Windows → `spawnSync('where.exe', ['claude'], {encoding:'utf8', timeout:5000})`, first non-empty line ending in `.exe` or `.cmd`, else first line; others → `which claude`. Null if none.
- `claudeVersion(p)`: `spawnSync(p, ['--version'], {timeout:10000, encoding:'utf8', shell: p.endsWith('.cmd')})`; ok when exit 0; text = trimmed stdout first line.
- `claudeLoggedIn(p)`: `spawnSync(p, ['auth','status'], {timeout:10000, ...})`; **exit code 0 = logged in**, anything else = not. (Bounded probe P-C1 in WP-10 records the actual output for both states; if exit codes do not differ, set this row to `unknown` — shown amber "Belum bisa dicek, akan diminta login saat mulai" — and do not block Execute.)
- `stackUp()`: TCP connect to `127.0.0.1:8765` and `127.0.0.1:5175`, 800 ms timeout each; both open = up.
- `mcpLinked(playground, briefRoot)`: parse `<playground>/.mcp.json`; ok when `mcpServers.sibambo.env.SIBAMBO_BRIEF_ROOT` equals `briefRoot` after `path.resolve` and lower-casing on Windows.
- `status()` → `{claude:{ok,version,path}, login:'ok'|'no'|'unknown', stack:boolean, linked:boolean, ready: claude.ok && login!=='no' && stack && linked}`; memoised 10 s; `?fresh=1` bypasses.
- Config: `SILABS_PLAYGROUND` (default Windows strict `D:\projects\sibambo\playground`, else `<workspace>/playground`), `SILABS_EDITOR_ROOT` (default `<workspace>/sibambo-editor`). C: refusal like `paths.ts`.

### C-A2 · `src/lib/server/launchScripts.ts` and `/api/agent/*`

- `safePath(p)` = D11 regex; throws `LaunchError(422)`.
- `writeScript(name, lines)` → `<briefRoot>/.launch/<name>.cmd`, CRLF, ASCII only (reject non-ASCII path → 422), atomic.
- `run-claude-<briefId>.cmd`:
  ```
  @echo off
  chcp 65001 >nul
  title SILABS - Claude Code
  cd /d "<playground>"
  "<claudePath>" "<D7 message>"
  ```
- `start-editor.cmd`: `@echo off` / `title Sibambo Editor` / `cd /d "<editorRoot>"` / `node tooling\local-demo\launch.mjs --brief-root "<briefRoot>"`.
- `login.cmd`: `@echo off` / `title Login Claude Code` / `"<claudePath>" auth login` / `pause`.
- Routes (all D10-guarded, JSON): `POST /api/agent/status` → `status()`; `POST /api/agent/start-editor` → 409 if `stack` already up, else spawn (D6) and return 202; `POST /api/agent/login` → spawn, 202; `POST /api/agent/launch {briefId}` → require `active.json.briefId === briefId` (409 otherwise), require `status().ready` (412 with the status body otherwise), write + spawn, return 202 `{launchedAt}`. Non-Windows → 501.
- Never pass request strings into a script except the validated `briefId`.

### C-A3 · UI wiring (functional part; visual design is WP-11)

- `/siapkan`: 4 rows from `status`; row actions: Claude missing → text "Pasang Claude Code (lihat claude.com/claude-code), lalu tekan Periksa lagi"; login `no` → button **Login** (`/api/agent/login`); stack down → **Nyalakan Editor**; not linked while stack up → text "Matikan lalu nyalakan lagi launcher Editor agar Sibambo terhubung". Button **Periksa lagi** (`fresh=1`). Beranda shows step 0 with a green/red dot from `status`.
- Ringkasan `start()`: save summary → activate → if `status().ready` → `POST /api/agent/launch` → state `launched` (message "Claude Code sedang bekerja di jendela terminal baru. Lihat hasilnya di Editor." + link `http://127.0.0.1:5175` target `_blank`); else navigate to `/siapkan?next=launch&brief=<id>` which, once ready, shows a **Mulai desain sekarang** button calling launch. Remove `AGENT_LINE`/**Salin kalimat** from the main panel; keep it inside a collapsed `<details>` "Pakai agent lain (Codex / Antigravity)".

### C-B1 · Builder `service/brief_reader.py`

- `PARTS` values become tuples of accepted schemaVersions: `'program': ('room-program.json', ('room-program-v1','room-program-v2'))`, others one-element tuples; add `'story': ('owner-story.json', ('owner-story-v1',))`.
- New `NARRATIVE = 'design-brief.md'`, `MAX_MD = 64*1024`. Part `'narrative'`: missing → `NOT_FOUND`; > MAX_MD or not UTF-8 → `BRIEF_INVALID`; ok → `{'ok':True,'part':'narrative','bytes':n,'_text':md}`; `brief_result` returns `TextContent(text=md)` with structured content without `_text`.
- Allowed parts message: `index, narrative, profile, site, program, story, summary, snapshot`. `index.parts` adds `narrative` and `story`.
- `TOOLS['read_brief']` description: `"Read the owner's confirmed SILABS design brief (read-only). Start with part 'narrative' (the whole brief as readable text); detail parts: profile, site, program, story, summary, snapshot; index lists them. Works while the Editor is offline."`

### C-B2 · Builder guide

- `addon_tools.py::INSTRUCTIONS_ADDON`: replace the sentence quoted in Finding 5 with the D5 sentence. Update `EXPECTED_INSTRUCTIONS`.
- `index.md`: row `| design-process | how to turn a brief into a designed house: site, concept, elements, report |` after the `brief` row. Keep ≤ 2048 bytes.
- `brief.md`: §Order first sentence becomes "Call `read_brief('narrative')` first: it is the whole brief in plain text, including the owner's own words." Keep the rest; §Next becomes "Follow `read_guide('design-process')`." Keep ≤ 8192 bytes.
- New `design-process.md` (≤ 8192 bytes, no example blocks), headings exactly: **1 · Understand** (read `narrative`; write to the owner 3–5 experience goals, each quoting the owner's words; list hard constraints; list unknowns with the assumption you will use; ask at most 3 questions and only when a missing fact would change the layout — otherwise proceed), **2 · Read the site** (lot size and shape, road and gang sides, facing, hot afternoon side, wind, noise; decide zoning: public/buffer at the street, private and service at the back), **3 · Concept** (sketch two concepts in one sentence each; choose one and say why; name 3–6 design moves, each tied to a goal — examples: buffer zone with carport + terrace + see-through fence + planting against noise and for child safety; deep overhangs/canopy and few openings on the hot facade; openings on opposite walls or a small court for cross ventilation; skylight/clerestory for soft light; open living–dining–kitchen line of sight), **4 · Plan and massing** (exact dimensions from the program win over usulan sizes; check circulation; walls continuous per `walls`), **5 · Elements that express the concept** (model the moves, not only walls and one roof: fence, gate, planters/garden, canopies, overhangs, roof height changes, clerestory/skylight, screens, colours by material; every element must trace to a move), **6 · Check and report** (`check_model`, `get_floor_plan`; then a table *goal → design move → where in the model*; list assumptions and what a licensed professional must check). Final paragraph **Avoid**: stacking boxes without a site response; leaving lot edges unmodelled when the brief talks about the street; ignoring the owner's words; claiming legal or structural compliance.
- `tests/test_addon_guide.py`: `TOPICS` + `'design-process'` (count text "thirteen"), `EXPECTED_INSTRUCTIONS`, `examples_of('design-process') == []`.
- Editor `apps/editor/unit/guide/guide-examples.test.ts`: `TOPICS` + `'design-process'`, title count, `expect(examplesOf('design-process')).toEqual([])`.

### C-B3 · Builder `service/local_calls.py` (D12)

`log_local_call(tool: str, args: dict, ok: bool, nbytes: int, env=os.environ, now=None) -> None`: root = `env.get('SIBAMBO_LOCAL_RUN_ROOT')`; empty → return. Path `root/local-calls/<YYYY-MM-DD>.jsonl` (Asia/Jakarta = UTC+7 fixed offset). Line `json.dumps({'t': iso+07:00 ms, 'slot': env.get('SIBAMBO_CLIENT_SLOT',''), 'pid': os.getpid(), 'tool': tool, 'args': args, 'ok': ok, 'bytes': nbytes}, ensure_ascii=False)`. `mkdir(parents=True, exist_ok=True)`, append mode, any `OSError` swallowed. Called from the `guide` and `brief` tool functions in `addon_tools.register_addon_tools` right before returning (args `{'topic': topic}` / `{'part': part}`; `nbytes` = length of the main text/PNG). No change in `stdio_bridge.py` unless the call cannot be placed there (then STOP S3).

### C-L1 · Editor launcher (D9)

- `lib.mjs`: new `buildClaudeSettings(existing)` → returns merged object per D9; `syncPlayground({..., agentPermissions = true})`: when clients include `claude-code` and `agentPermissions`, read `<playground>/.claude/settings.json` (missing → `{}`; unparsable → push warning `Peringatan: .claude/settings.json tidak bisa dibaca, izin Sibambo tidak ditambahkan.` and skip), `mkdirSync('.claude')`, `update('.claude/settings.json', JSON.stringify(merged,null,2)+'\n')`.
- `launch.mjs`: flag `--no-agent-permissions` → `agentPermissions:false`. README §4 Claude Code: one paragraph explaining the file and the flag.

### C-P1 · Persona `demo-cibodas` and retention test

- `fixtures/personas/demo-cibodas.json`: stage-1 answers matching the text (2 adults, 1 toddler; atmosphere `sejuk`/`teduh`; etc.), `story.entries`: profil = paragraph 3 of the owner text (perasaan, anak, silau) verbatim; lokasi = paragraph 1 verbatim; program = paragraph 2 verbatim; `siteFacts` = {8, 12, hook, barat-daya, 4, gang, 1.5, sedang, barat-laut, {33,35}, "lempung merah padat, muka air tanah ±1,8 m"}; program: 1 floor; carport mobil; ruang tamu+keluarga with `dimensionsM 4×4.5` on Ruang keluarga; kt-utama 3.5×3.5; kt-lain 3×3; 1 kamar mandi; ruang makan; dapur; ruang cuci luar; teras.
- Unit `unit/designBrief.test.ts`: (a) all nine headings in order; (b) each of these strings occurs: `8 × 12`, `96`, `hook`, `barat daya`, `4 m`, `1,5`, `sedang`, `barat laut`, `33`, `35`, `lempung`, `1,8`, `balita`, `4 × 4.5`, `3.5 × 3.5`, `3 × 3`, `adem`, `silau`, `carport`; (c) none of `undefined|null|NaN|[object Object]` and none of the option slugs from `questions.ts`/`story.ts` appear outside §1; (d) deterministic: same input twice → identical string; (e) all-null input → valid document with the empty-state lines; (f) > 64 KiB story → output ≤ 64 KiB and ends with `\n`.

---

## Invariants

1. The app never calls an LLM; `compileDesignBrief` is pure (no I/O, no `Date.now`).
2. v1 schemas and their files keep their bytes; only `program` moves to v2.
3. Owner text appears in `design-brief.md` verbatim (only `\r` removed) and is never placed in a command line or script.
4. `/api/agent/*` spawns only the three fixed scripts; without valid token + Origin nothing is spawned.
5. Execute is impossible while the brief is not active or the checklist is not ready.
6. `read_brief` stays read-only, offline, path-free; `local-calls` lines never contain returned content.
7. The nine Editor tools and their tests are unchanged; topics other than `index`, `brief`, `design-process` are byte-identical.
8. All written files stay under brief root, playground and run root; C: refused in strict mode.

## Edge Cases and Failure Semantics

| Case | Behaviour |
|---|---|
| Claude not installed | Row red; Execute disabled; text per C-A3. |
| `auth status` unclear (P-C1) | Row amber, Execute allowed; Claude asks to log in inside its console. |
| Editor already running when **Nyalakan Editor** pressed | 409 → message "Editor sudah menyala." |
| Launcher started without `--brief-root` matching app root | `linked:false`; text per C-A3. |
| Owner presses Execute twice | Second console opens (allowed; documented in README: "satu jendela = satu sesi agent"). |
| Path with `&`, `%`, non-ASCII | 422, nothing spawned, message shown. |
| `design-brief.md` write fails | activate fails 500; `active.json` unchanged; UI shows error, no launch. |
| Old brief (v1 program, no story) | `read_brief('narrative')` → NOT_FOUND until owner re-activates; JSON parts work. |
| Map path used and LF also filled | Site context wins in §4; site facts still listed under "Catatan pemilik tentang lahan" in §4 after the site lines. |

---

## Work Packages

ID map (for anyone who saw the first draft): WP-01 O-4 · WP-02 reconnect #41 · WP-03 Neon gates · WP-04 PLAN arch v3 · WP-05 merge #103/#43 · WP-06 story · WP-07 design brief · WP-08 Builder · WP-09 launcher permissions · WP-10 setup + Execute · WP-11 UI · WP-12 owner comparison.

Two-step integration. **Step 1 = Editor track (Neon + Jarwo)**, **Step 2 = Brief→Execute track**. Step 2 does not depend on Step 1 except where stated. Each WP has one owner; suggested owners are proposals for the owner (Kais) to confirm in Notion before claiming. Implementers: any eligible implementer; if delegation is explicitly authorized, GPT-6 Luna at max effort with the ownership below. Reviewer: Gemini 4 Neon (independent reviewer per Projects rule) unless Neon implemented the WP, then another capability-eligible reviewer.

### Step 1 · Editor track

**WP-01 — O-4 fix to PR (Jarwo) · risk medium.** Rebase `fix/wp12-o4-exterior-wall-selection` on Editor SE-05 `8b5ad81`; run `bun run check`, `bun test unit --timeout 30000`; open PR to `work/se-05/full-sync-20261113` with an implementation summary; independent review; owner re-test O-4 (select/modify an exterior wall in the viewport and via agent). Stop: golden `t-p2-elements.txt` conflicts with any SE-05 golden → report, do not re-pin others.

**WP-02 — Reconnect fix #41 (Jarwo) · risk low.** Rebase on `8b5ad81`, undraft, review, owner re-test offline→online.

**WP-03 — Close Neon's WP1 gates (Neon + owner) · risk low.** Run `tests/agent-addon.spec.ts` from the main checkout at SE-05 tip; owner runs M1/M2 of SIB-EDITOR-DETAIL-001; Neon writes `IMPLEMENTATION_SUMMARY_…_SIB-EDITOR-DETAIL-001_v1.1.md` correcting "not merged" → merged at `8b5ad81`/`ff22d61` and recording M1/M2 results.

**WP-04 — PLAN SIB-EDITOR-DETAIL-001 v1.1 (WP3 arch v3) (Neon, planner) · depends WP-01 merged.** Uses EV1–EV3 (review N4). Planning only; it must decide library storage within the 512 KiB arch cap, consumer compatibility (Rooms/Benchmark readers, model-viewer none), and the face budget. Not part of this plan's contracts.

### Step 2 · Brief→Execute track

**WP-05 — Merge v1.0 prerequisites (owner + reviewer) · risk low.** Rebase Builder PR #103 on `ff22d61` (expected clean: v1.0 summary says base moved by one unrelated commit), review, merge; then Editor PR #43 (its guide test needs #103), review, merge. Acceptance: Builder full suite and Editor launcher+guide tests green on the merge commits. Everything below branches from these SE-05 tips.

**WP-06 — Story capture + room dimensions (silabs-generator) · suggested owner: dev A · risk medium · depends WP-05.** C-S1, C-S2, C-S3; unit tests T1–T4; Playwright P1. Files: `story.ts`, schemas, `validate.ts`, `storage.ts` (PARTS story, program v2), `program.ts`, `RoomCard.svelte`, routes `tahap-1/[step]`, `tahap-2`, `tahap-3`, and only the **Pesan untuk arsitek** textarea in `ringkasan`. Acceptance: T1–T4, P1, `bun run check`.

**WP-07 — Design-brief compiler + activate + Cibodas persona · dev A (after WP-06) · risk medium.** C-S4, C-S5, C-P1; tests T5 (= C-P1 a–f), T6 (activate writes md before active.json; failure leaves active.json absent). Acceptance: T5, T6, existing E4 updated to assert `design-brief.md` exists.

**WP-08 — Builder read_brief parts + guide + local-call log (+ Editor guide test) · suggested owner: dev C · risk medium · depends WP-05.** C-B1, C-B2, C-B3 and the Editor `guide-examples.test.ts` edit (same PR pair: Builder PR first, Editor test PR second). Fixture for B-tests: write a minimal `design-brief.md` and `owner-story.json` in the test temp root (do not wait for WP-07). Tests B1–B6. Acceptance: Builder full suite `python -m unittest discover -s tests`, Editor guide test with `SIBAMBO_BUILDER_ROOT` = WP3 branch.

**WP-09 — Launcher `.claude/settings.json` (Editor tooling) · suggested owner: dev D · risk low · depends WP-05.** C-L1; tests L1–L3. Acceptance: `bun test ./apps/editor/unit/launcher`, `bun run check`.

**WP-10 — Setup + Execute (silabs-generator server + wiring) · suggested owner: dev B · risk high (process spawning) · depends WP-05; parallel with WP-06/WP-07 (disjoint files except `ringkasan/+page.svelte` `start()` — WP-06 only adds a textarea there; merge WP-06 first, then rebase WP-10).** Steps: (1) probe **P-C1**: run `claude auth status` logged in and logged out (owner may need to do the logged-out run; record exit code + stdout in `D:\projects\sibambo\outputs\exp-onboard-v11-probes\<date>\`); (2) C-A1, C-A2, C-A3; (3) tests T7–T10, P2. Acceptance: T7–T10, P2; manual smoke by owner (M3).

**WP-11 — UI rebuild (silabs-generator) · NOT SAFE FOR LOWER-CAPABILITY DELEGATION · suggested owner: an Opus-class model or a human designer with owner review · depends WP-06, WP-07, WP-10 merged.** Why not safe: the owner rejected the current look; success is a visual judgement. Mechanical requirements that ARE fixed:
1. App shell: ≥ 1024 px a left vertical stepper (0 Siapkan · 1 Cerita · 2 Lokasi · 3 Ruang · 4 Ringkasan · 5 Desain) with done/current/locked states; < 1024 px a top progress bar with the current step name. Content width 720 px.
2. Beranda: title "Rancang rumahmu bersama AI", one-sentence subtitle, the 6 steps as a horizontal row of cards (icon from `@lucide/svelte`, title, one line), primary **Mulai**, and "Lanjutkan" cards for existing briefs showing **human title** (C-S4 title) + date — the raw `b-…` id only inside a "Detail" disclosure.
3. Question screens: options as image/icon cards (2 columns ≥ 640 px), large tap targets (≥ 56 px), one question per screen, Lewati as a text link bottom-left, Lanjut bottom-right.
4. Ringkasan: the compiled brief rendered as a document (Markdown → HTML with a minimal renderer; no raw HTML from user text — escape everything), one rating control per section (D13) at the section header, **Pesan untuk arsitek** at the end, then the big **Mulai desain dengan Claude Code** button.
5. After launch: a "sedang bekerja" panel with the Editor link and a short list "Yang akan dilakukan agent" (the six phase names of `design-process`).
6. Keep tokens from v1.0 C-UI; no web fonts; WCAG AA contrast; focus visible; keyboard path through every screen.
Acceptance: existing Playwright specs updated and green; owner gate ONB-M2.

**WP-12 — Owner comparison (owner) · depends WP-05…WP-11.** See Manual Gates ONB-M1.

---

## Test and Verification Contract

| ID | File | Input → expected | Negative |
|---|---|---|---|
| T1 | `unit/story.test.ts` | upsert/remove entries; 2000-char limit | text > 2000 rejected by schema |
| T2 | `unit/schemas.test.ts` | valid owner-story and room-program-v2 pass | extra key / `dimensionsM.widthM = 0.5` fail |
| T3 | `unit/program.test.ts` | `setDimensions(4,4.5)` → area 18, size custom, source user | `null` restores catalogue size, no `dimensionsM` |
| T4 | `unit/storage.test.ts` | `PUT story` atomic write | story for unknown brief → 404 |
| T5 | `unit/designBrief.test.ts` | C-P1 (a)–(f) | (c) |
| T6 | `unit/storage.test.ts` | activate writes md then active.json | compile throws → no active.json |
| T7 | `unit/agent.test.ts` | `status()` with injected spawn/tcp/fs fakes → all combinations | `ready` false when any of claude/stack/linked false |
| T8 | `unit/launchScripts.test.ts` | scripts byte-exact for sample paths (CRLF) | path with `&` or `é` → LaunchError 422 |
| T9 | `unit/agentApi.test.ts` | launch with valid token+Origin+active+ready → spawn called once with `('cmd.exe',['/k',script],{detached:true,…})` | missing token → 403, wrong Origin → 403, inactive brief → 409, not ready → 412; spawn never called |
| T10 | same | start-editor when stack up → 409 | no spawn |
| P1 | `tests/story.spec.ts` | S0 text saved; LF form saved and site skipped; room exact size | Lewati on S0 stores no entry |
| P2 | `tests/execute.spec.ts` | `SILABS_FAKE_AGENT=1` (env switch in `agent.ts`: status from a fixture, spawn replaced by a recorder writing `<briefRoot>/.launch/fake-spawn.json`) → finish persona → Mulai desain → "sedang bekerja" shown, fake-spawn has the run-claude script | not ready fixture → redirected to /siapkan, no fake-spawn file |
| B1–B6 | Builder `tests/test_brief_reader.py`, `test_addon_guide.py`, `test_local_calls.py` | narrative ok/missing/too big/non-UTF-8; program v2 accepted; story ok; topics + instructions; local-call line format, date file, swallow OSError | narrative never returns a path; no content in log |
| L1–L3 | Editor `apps/editor/unit/launcher/agent-permissions.test.ts` | new file; merge into existing; unparsable left alone + warning | `--no-agent-permissions` writes nothing |

Representativeness: T5 uses the owner's real case text (Cibodas), not a synthetic one. P2 does not start Claude (fake spawn); the real launch is M3.

## Expected Final Diff

- silabs-generator: ~8 new files (story, designBrief, agent, launchScripts, 2 schemas, siapkan route, 4 api routes, persona), edits in program/storage/summary/validate/routes; WP-11 touches most `.svelte` files. Scope drift: any LLM SDK, any new server dependency for process control, a database, websockets.
- Builder: `brief_reader.py`, `addon_tools.py`, new `local_calls.py`, 3 guide files, 3 test files. Drift: edits to relay/recorder/service.
- Editor: `tooling/local-demo/*`, guide test, one new launcher test. Drift: anything under `apps/editor/src/**`.

## Checkpoints

- **CP0** after WP-05: #103 and #43 merged, suites green. Gate for WP-06…WP-10 branches.
- **CP1** after WP-06+WP-07: T1–T6, P1 green; `design-brief.md` for `demo-cibodas` saved under `D:\projects\sibambo\outputs\exp-onboard-v11\cp1\` and attached to the summary. Owner may read it (it is the agent's input).
- **CP2** after WP-08+WP-09: B1–B6, L1–L3 green; scripted MCP stdio client (no LLM, like v1.0 CP5) calls `read_brief('narrative')` and `read_guide('design-process')` and the two lines appear in `local-calls`.
- **CP3** after WP-10: T7–T10, P2 green; P-C1 receipt exists.
- **CP4** after WP-11: all Playwright green; owner M2.
- **CP-FINAL**: owner M1, M3.

## Stop Conditions

- S1 `claude` CLI lacks positional prompt or `auth status` on the owner machine → stop WP-10, report.
- S2 Claude Code ignores `.claude/settings.json` keys (owner reports per-tool prompts in M3) → record, do not switch to `--dangerously-skip-permissions`; route to REVIEW.
- S3 `log_local_call` cannot be called from `register_addon_tools` → stop C-B3, report.
- S4 `detached:true` does not open a visible console on the owner machine (M3) → stop, REVIEW (do not try `start`/`wt` variants ad hoc).
- S5 Any v1 schema needs a change → stop.
- S6 Builder/Editor SE-05 moved and conflicts with listed files → stop, report.

## Manual Gates

| ID | Owner | Steps | Expected |
|---|---|---|---|
| ONB-M1 | Kais | Load persona **demo-cibodas**, walk all screens, Mulai desain; let Claude Code finish. Then in a fresh document paste the original Cibodas prompt into Claude Code (same model). Compare the two models side by side (3D + denah). | System result is at least as creative and responsive (buffer to the street, child safety, shade on south-west, soft light, open living–kitchen). If worse → REVIEW with both session ids and the `design-brief.md`. |
| ONB-M2 | Kais | Walk the new UI on laptop width and on a phone-width window. | Accepts the look; lists anything still "parah". |
| ONB-M3 | Kais | From a fresh boot: open onboarding, go to Siapkan, press Nyalakan Editor and Login if red, finish a brief, press Mulai desain. | A console opens, Claude Code starts in the playground, no per-tool permission prompt for `sibambo`, agent reads narrative first (`local-calls` file shows it). |
| EDT-M | Kais | O-4 and reconnect re-tests (WP-01/E2); M1/M2 of SIB-EDITOR-DETAIL-001 (WP-03). | Pass or a recorded fail with session id. |

Owner LLM testing stays owner-run; implementers never run Claude Code against the MCP as evidence (Owner-driven MCP testing rule). P2 uses a fake spawn for that reason.

## Executor Completion Report Requirements

Per WP: files changed, material deviations, tests run with counts, unverified claims, diff-scope comparison with §Expected Final Diff, commit SHAs and PR links, and a **User Test Card** (what changed, how to start, what to look at, how to report: brief id + session id + `local-calls` file).
