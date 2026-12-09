# HANDOFF PROMPTS — SIB-EXP-ONBOARD-001 v1.1 · WP-06 … WP-10

| Field | Value |
|---|---|
| Version | v1.1 |
| Supersedes | [v1.0](HANDOFF_PROMPT_2026-12-09_SIB-EXP-ONBOARD-001-WP06-WP10_v1.0.md) — v1.0 assumed the owner's folder layout; an implementer on another machine could not find the plan or AGENTS.md |
| Date | 2026-12-09 (Asia/Jakarta) |
| Author | Claude Opus 5.5 (reviewer/replanner) |
| Remote copy (all docs) | https://github.com/KaisAbiyyi/silabs-generator/tree/main/docs/sibambo-workspace (private; team has access) |
| Governing plan | [MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EXP-ONBOARD-001_v1.1.md](MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EXP-ONBOARD-001_v1.1.md) (FROZEN) |
| Gate passed | CP0 — [WP-05 review](../implementation-review/IMPLEMENTATION_REVIEW_2026-12-09_SIB-EXP-ONBOARD-001-WP05_v1.0.md) |
| Tracker | Notion "Main Project · SIB-EXP-ONBOARD-001 v1.1 — WP-01…WP-12 Tracker" |

How to use this file:
- Each section below is one self-contained prompt. Copy the whole section, from `### PROMPT` to the end of that section, into the implementer's session.
- The owner (Kais) confirms the implementer in Notion before anyone claims a WP. The owner names are suggestions only.

## Machine setup — read before any prompt (all WPs)

These prompts run on **any** team machine, not only the owner's.

1. **`<WORKSPACE>`** = one folder that holds the repos **side by side**: `silabs-generator`, `sibambo-bomc-builder`, `sibambo-editor`. On the owner's machine it is `D:\projects\sibambo`; on yours it might be `D:\Project tim\Sibambo`. Clone any repo you lack into it:
   ```powershell
   git clone https://github.com/KaisAbiyyi/silabs-generator.git "<WORKSPACE>\silabs-generator"
   git clone https://github.com/KaisAbiyyi/sibambo-bomc-builder.git "<WORKSPACE>\sibambo-bomc-builder"
   git clone https://github.com/KaisAbiyyi/sibambo-editor.git "<WORKSPACE>\sibambo-editor"
   ```
   A checkout with an empty `main` (no commits) is not usable. Run `git fetch origin` then `git checkout -B main origin/main`, or clone fresh.
2. **`<DOCS>`** = `<WORKSPACE>\silabs-generator\docs\sibambo-workspace`. After `git pull` on `silabs-generator` `main` it contains:
   - `AGENTS.md` (workspace rules: IMPLEMENT, PUSH, owner-driven testing);
   - `implementation-plan\` (plan v1.1, these prompts);
   - `implementation-review\`;
   - `implementation-summary\`.

   The same files are on GitHub: https://github.com/KaisAbiyyi/silabs-generator/tree/main/docs/sibambo-workspace
3. **Paths written as `D:\projects\sibambo\...` inside the frozen plan mean `<WORKSPACE>\...` on your machine.** Do not create `D:\projects\sibambo` just to match them.
4. **Drives.** The owner's rule is "outputs on D:, never C:". On your machine:
   - keep scratch, worktrees and outputs under `<WORKSPACE>\scratch` and `<WORKSPACE>\outputs`;
   - if `<WORKSPACE>` is not on D:, set `SIBAMBO_ALLOW_ANY_DRIVE=1` for commands and tests that refuse C:.
   - Strict-mode tests that assert the D: defaults must still pass unchanged, because they use fixed sample paths.
5. **Builder Python** (WP-08; the Editor launcher tests in WP-09 may need it): use the `builder-v2` venv described in Editor `tooling/local-demo/README.md`, at `<WORKSPACE>\outputs\venvs\builder-v2`.
6. **Playwright:** if browsers are missing, run `bunx playwright install chromium`.
7. **Notion:** most sessions have no Notion connector. Report your PR link and status to the reviewer (Kais), who updates the tracker. Do not stop because Notion is unavailable.
8. **GitHub access:**
   - all of you can push branches to `silabs-generator` and `sibambo-editor`;
   - `sibambo-bomc-builder` push access is Nazar and Jrew14 today. If you cannot push, stop and ask the owner for access. Do not fork.

## Base commits (as of CP0)

| Repo | Branch to start from | Commit |
|---|---|---|
| silabs-generator | `main` | current tip (contains `ba856d7` + the docs commit) |
| sibambo-bomc-builder | `work/se-05/full-sync-20261113` | `54f50da` |
| sibambo-editor | `work/se-05/full-sync-20261113` | `2c4456a` |

## Parallel map

| WP | Repo / files | Can run with | Must wait for |
|---|---|---|---|
| WP-06 | silabs-generator: story, program v2, tahap routes, one ringkasan textarea | WP-08, WP-09, WP-10 | — |
| WP-07 | silabs-generator: designBrief, activate, persona | WP-08, WP-09, WP-10 | WP-06 merged |
| WP-08 | Builder (+ one Editor test PR) | everything | — |
| WP-09 | Editor `tooling/local-demo` | everything | — |
| WP-10 | silabs-generator: server agent, launch scripts, siapkan, api/agent, ringkasan `start()` | WP-06, WP-08, WP-09 | rebase after WP-06 merges, before its own PR merges |

## Rules shared by every prompt (already included in each prompt)

- Work in a **new git worktree** under `<WORKSPACE>\scratch\worktrees\exp-onboard-v11\<wp>\`. Never work in the main checkouts, which hold other people's work.
- Set `TEMP` and `TMP` to `<WORKSPACE>\scratch\exp-onboard-v11-tmp\` for every test run. All outputs go on D:.
- **Never merge your own PR.** The reviewer merges.
- **Never run Claude Code, Codex or another LLM against the MCP as evidence.** Automated checks only. LLM-behaviour testing is owner-run.
- A failed gate stays failed. On a stop condition, write the evidence in your summary and stop. Do not redesign.
- Every implementation ends with a summary `IMPLEMENTATION_SUMMARY_2026-12-DD_SIB-EXP-ONBOARD-001-WPNN_v1.0.md`. For **silabs-generator** WPs, commit it in your PR under `docs/sibambo-workspace/implementation-summary/`. For **Builder/Editor** WPs, paste the full summary into the PR body; the reviewer files it. The summary must contain:
  - WP status;
  - files changed;
  - commits and PR link;
  - checks run, with their output counts;
  - material deviations (none expected);
  - unverified claims;
  - a **User Test Card** (what changed, how to start, what to look at, how to report).

---

## WP-06 — Story capture + room dimensions

### PROMPT

You are implementing **WP-06 of SIB-EXP-ONBOARD-001 v1.1** in the repo `<WORKSPACE>\silabs-generator`. The stack is SvelteKit 2, Svelte 5, Tailwind 4, Bun and AJV, and the dev server runs on port 5176. Execute only this WP.

**Read first, in this order:**
1. `<DOCS>\AGENTS.md`, sections IMPLEMENT and PUSH.
2. The plan `<DOCS>\implementation-plan\MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EXP-ONBOARD-001_v1.1.md`, these sections:
   - Locked Architecture Decisions D1 and D2;
   - Implementation Contracts **C-S1, C-S2, C-S3**;
   - Invariants;
   - Edge Cases;
   - Test contract rows **T1–T4, P1**;
   - Stop Conditions.
3. The current code:
   - `src/lib/onboarding/{program.ts, questions.ts, site.ts, summary.ts}`
   - `src/lib/server/storage.ts`
   - `src/lib/schemas/*.schema.json`
   - `src/lib/validate.ts`
   - `src/routes/tahap-1/[step]/+page.svelte`, `src/routes/tahap-2/`, `src/routes/tahap-3/+page.svelte`, `src/routes/ringkasan/+page.svelte`
   - `RoomCard.svelte`

**Setup.**
- Create the worktree `<WORKSPACE>\scratch\worktrees\exp-onboard-v11\wp-06` from the current `origin/main` (it must contain `ba856d7`), on branch `work/exp-onboard-v11/wp-06-story`.
- Set `TEMP` and `TMP` to `<WORKSPACE>\scratch\exp-onboard-v11-tmp\`.
- Run `bun install`.

**What to build.** The goal is that the owner's own words, map-free site facts and exact room sizes are captured. Build exactly C-S1…C-S3:
1. New `src/lib/onboarding/story.ts`:
   - It exports `STORY_MAX = 2000`, `STORY_HINTS` (fixed copy; at least `profil`), `emptyStory(briefId)`, `upsertEntry(story, stage, text)` and `setSiteFacts(story, facts)`.
   - `upsertEntry` removes the entry when the text is empty or whitespace.
   - At most one entry per stage: `profil`, `lokasi`, `program`, `pesan`.
   - All functions are pure.
   - Label maps go here for every `siteFacts` enum value, in Indonesian, without slugs. WP-07 will use them.
2. New schema `src/lib/schemas/owner-story-v1.schema.json`:
   - Exactly the C-S1 shape, with `additionalProperties:false` everywhere.
   - Number ranges and steps as written in C-S1.
   - `text` is 1..2000 characters; `soilNote` is at most 300.
3. New schema `room-program-v2.schema.json`:
   - A copy of v1, plus optional `dimensionsM {widthM, depthM}`, each 1.0–12.0 with step 0.1.
   - `size` adds `'custom'`.
4. `validate.ts`: register both new schemas. **Do not edit any v1 schema file** (stop condition S5).
5. `program.ts`:
   - `RoomEntry.dimensionsM?`; `'custom'` is allowed only in `RoomEntry.size`.
   - New pure `setDimensions(room, d | null)`, exactly as C-S3 says. Area = `Math.round(w*d*10)/10`.
   - `buildProgram` emits `schemaVersion:'room-program-v2'`.
6. `storage.ts`:
   - `PARTS` gains `story → owner-story.json / owner-story-v1`.
   - `program` now validates as v2. An existing file whose `schemaVersion === 'room-program-v1'` still validates against v1 when read.
   - `PUT /api/brief/{id}/story` uses the same atomic write and validation path as the other parts. An unknown brief returns 404.
7. Routes (C-S2):
   - **Tahap 1:** add a special first step `S0` to both quick and full paths. Do **not** add S0 to the 19-row `QUESTIONS` catalogue. Content:
     - title "Ceritakan rumah impianmu dengan kata-katamu sendiri";
     - an 8-row textarea with counter `n/2000`;
     - the hint copy;
     - buttons Lewati and Lanjut.
     - Lewati stores no entry.
   - **Tahap 2:**
     - L0 offers **Pakai peta** (the existing flow) and **Isi tanpa peta**.
     - Isi tanpa peta goes to a new `LF` screen with the siteFacts form plus the `lokasi` textarea. It saves the story, writes `buildSkippedSite()` (unchanged) for `site`, then continues to tahap 3.
     - The map path shows the `lokasi` textarea on L6 under the summary card.
   - **Tahap 3:**
     - Each `RoomCard` gets an **Ukuran pasti** toggle with lebar/panjang inputs in metres. When it is on, the size chips are disabled.
     - Add a `program` textarea under the room list.
   - **Ringkasan:** add **only** the **Pesan untuk arsitek (AI)** textarea, saved as stage `pesan`. Do not touch `start()`, `AGENT_LINE` or anything else there; WP-10 owns those.
8. Tests:
   - Unit T1 → new `unit/story.test.ts`.
   - T2 → new `unit/schemas.test.ts`, including the negatives: an extra key fails, and `widthM = 0.5` fails.
   - T3 → extend `unit/program.test.ts`.
   - T4 → extend `unit/storage.test.ts`.
   - Playwright P1 → new `tests/story.spec.ts`, exactly as in the plan's test contract.
   - Update the existing specs and tests that break because of the new S0 step or program v2. Change their expectations only; never weaken their assertions.

**Not to touch:**
- `designBrief.ts`, which does not exist yet and belongs to WP-07.
- `storage.ts::activate`, which belongs to WP-07.
- `src/lib/server/agent.ts`, `launchScripts.ts`, `/api/agent/*`, `/siapkan`, `+layout.server.ts`, Beranda and the `start()` logic, which belong to WP-10.
- Any v1 schema.
- Visual redesign (WP-11). Use existing components and styles.
- Any LLM SDK, database or new server dependency.

**Acceptance (all must pass on your branch):** `bun run check`, `bun test ./unit`, `bunx playwright test`.

**Stop conditions:**
- **S5:** a v1 schema would need to change.
- **S6:** `main` moved and conflicts with your files.
- A contract in C-S1…C-S3 is impossible as written.

On any of these: stop, record the evidence, and do not improvise.

**Deliver:**
1. Commit with messages prefixed `SIB-EXP-ONBOARD-001 WP-06:` (add a co-author trailer only if your own tool requires one).
2. Run `git fetch`, then push the branch.
3. Open a PR to `main` titled `SIB-EXP-ONBOARD-001 WP-06: story capture + room dimensions`.
4. Do **not** merge.
5. Write the summary `IMPLEMENTATION_SUMMARY_<date>_SIB-EXP-ONBOARD-001-WP06_v1.0.md` with test counts, and a User Test Card that shows where the owner types their story, what Isi tanpa peta asks, and where the exact room size is set.
6. Tell the reviewer the PR link (the reviewer sets Notion WP-06 to **Review**; update Notion yourself only if your session has Notion access).

---

## WP-07 — Design-brief compiler + activate + Cibodas persona

### PROMPT

You are implementing **WP-07 of SIB-EXP-ONBOARD-001 v1.1** in `<WORKSPACE>\silabs-generator`. **Precondition:** the WP-06 PR is merged into `main`. If it is not, stop and report "blocked: WP-06 not merged".

**Read first:**
1. `<DOCS>\AGENTS.md`, sections IMPLEMENT and PUSH.
2. The plan `<DOCS>\implementation-plan\MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EXP-ONBOARD-001_v1.1.md`, these sections:
   - D3, D13, D14;
   - **C-S4, C-S5, C-P1**;
   - Invariants 1–3;
   - Edge Cases;
   - test rows **T5, T6**;
   - CP1.
3. **Appendix A** at the end of this handoff file (`<DOCS>\implementation-plan\HANDOFF_PROMPT_2026-12-09_SIB-EXP-ONBOARD-001-WP06-WP10_v1.1.md`). It holds the owner's original Cibodas text, verbatim, split into the three story paragraphs. Review F1 (`<DOCS>\implementation-review\IMPLEMENTATION_REVIEW_2026-12-09_SIB-EXP-ONBOARD-001_v1.0.md`) explains why it matters.
4. Code:
   - `story.ts` (from WP-06), `program.ts`, `summary.ts` (especially `riskLine`), `questions.ts` label maps, `signals.ts`, `personas.ts`;
   - `storage.ts::activate` and `readPart`;
   - the existing personas in `fixtures/personas/*.json`;
   - the existing E4 test.

**Setup.** Create the worktree `<WORKSPACE>\scratch\worktrees\exp-onboard-v11\wp-07` from the current `origin/main` (which includes WP-06), on branch `work/exp-onboard-v11/wp-07-design-brief`. Set `TEMP` and `TMP` as in the shared rules, then run `bun install`.

**What to build:**
1. New `src/lib/onboarding/designBrief.ts`, exporting `compileDesignBrief({ briefId, profile, site, program, story, summary, compiledAt }): string`. It must follow **C-S4 to the letter**:
   - nine headings, exact text and order;
   - title rule;
   - §1 verbatim quoting with `> ` (only `\r` is removed);
   - the signal lists for §2 and §3;
   - §4 with three branches: site answered / siteFacts answered / unknown. When both are present, add the "Catatan pemilik tentang lahan" block after the site lines.
   - §5 as a table;
   - §6–§9.
   - Requirements:
     - Pure. No I/O, no `Date`; `compiledAt` is an argument.
     - Deterministic.
     - Never prints `undefined`, `null`, `NaN`, `[object Object]` or a raw slug. Use the label maps.
     - Output ends with exactly one `\n`.
     - At most 64 KiB, with truncation from the end of each §1 entry, appending `…`.
2. Ringkasan sections (D13): ratings are **per section of the brief**, with `itemId = 'sec-<n>'` for n = 1…9. `brief-summary-v1` stays unchanged. Change `summary.ts` and the ringkasan rating list only as far as needed to rate sections instead of signals, using existing components. The visual design is WP-11.
3. `storage.ts`:
   - `activate`: after the existing presence checks and **before** writing `active.json`:
     - read all parts (null when a part is missing);
     - compile with `jakartaIso(now)`;
     - write `design-brief.md` atomically (`.tmp` + rename);
     - check that it is at most 64 KiB.
     - Any error throws and leaves `active.json` unwritten.
   - Add `readNarrative(root, id)`; `readPart` accepts `'story'`.
4. New persona `fixtures/personas/demo-cibodas.json`, exactly per C-P1:
   - the three paragraphs from Appendix A, byte-for-byte;
   - `siteFacts` = {8, 12, hook, barat-daya, 4, gang, 1.5, sedang, barat-laut, {33,35}, "lempung merah padat, muka air tanah ±1,8 m"};
   - the listed rooms with their dimensions;
   - 1 floor.
   - Register it wherever the other personas are registered.
5. Tests:
   - **T5** = new `unit/designBrief.test.ts` with C-P1 checks (a)–(f), every listed string included.
   - **T6** in `unit/storage.test.ts`: the md is written before `active.json`; a compile throw leaves no `active.json`.
   - Update the existing E4 to assert that `design-brief.md` exists after activate.
   - Update `unit/personas.test.ts` for the new persona.

**CP1 evidence:**
- Generate `design-brief.md` for `demo-cibodas` and save it to `<WORKSPACE>\outputs\exp-onboard-v11\cp1\demo-cibodas-design-brief.md`. Use a tiny script or a test that writes there; do not commit generated output.
- Attach the path in your summary. The owner will read it, because it is the agent's actual input.

**Not to touch:**
- Agent, launch, siapkan and `/api/agent` code (WP-10).
- Builder and Editor repos.
- v1 schemas.
- Visual redesign.

Never call an LLM; the compiler is pure code.

**Acceptance:** `bun run check`, `bun test ./unit` (T5 and T6 included), `bunx playwright test`.

**Stop conditions:** S5, S6, or a C-S4 rule that conflicts with the real shape of the data. Stop and report; do not redesign the headings or the rules.

**Deliver:**
- Commits prefixed `SIB-EXP-ONBOARD-001 WP-07:`.
- A PR to `main`, not merged.
- The summary `…-WP07_v1.0.md` with the CP1 file path.
- A User Test Card: open the CP1 file, then check that the owner's words, the site facts and the room sizes are all there in readable Indonesian.
- Tell the reviewer the PR link(s); the reviewer sets Notion WP-07 to **Review** (do it yourself only if your session has Notion access).

---

## WP-08 — Builder read_brief parts + design-process guide + local-call log (+ Editor guide test)

### PROMPT

You are implementing **WP-08 of SIB-EXP-ONBOARD-001 v1.1**. It is a PR pair:
1. Builder `<WORKSPACE>\sibambo-bomc-builder` first.
2. Then a small Editor `<WORKSPACE>\sibambo-editor` test PR.

**Read first:**
1. `<DOCS>\AGENTS.md`: IMPLEMENT, PUSH, and "Owner-driven MCP testing".
2. The plan `<DOCS>\implementation-plan\MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EXP-ONBOARD-001_v1.1.md`, these sections:
   - D4, D5, D12;
   - **C-B1, C-B2, C-B3**;
   - Invariants 6–7;
   - test row **B1–B6**;
   - CP2;
   - stop condition S3.
3. The WP-05 review `<DOCS>\implementation-review\IMPLEMENTATION_REVIEW_2026-12-09_SIB-EXP-ONBOARD-001-WP05_v1.0.md`, finding 4. It covers the cp10 Builder pin.
4. Builder code:
   - `service/brief_reader.py`, `service/addon_tools.py`, `service/stdio_bridge.py` (read only);
   - `service/guide/addon/{index,brief}.md`;
   - `tests/test_brief_reader.py`, `tests/test_addon_guide.py`, `tests/test_addon_protocol.py`.
5. Editor code: `apps/editor/unit/guide/guide-examples.test.ts` and `.github/workflows/mcp-modeling-wp10.yml`.

**Setup:**
- Builder worktree: `<WORKSPACE>\scratch\worktrees\exp-onboard-v11\wp-08-builder` from `origin/work/se-05/full-sync-20261113` at `54f50da`, on branch `work/exp-onboard-v11/wp-08-brief-guide`.
- Editor worktree: `<WORKSPACE>\scratch\worktrees\exp-onboard-v11\wp-08-editor` from Editor SE-05 at `2c4456a`, on branch `work/exp-onboard-v11/wp-08-guide-test`.
- Python: the `builder-v2` venv (`<WORKSPACE>\outputs\venvs\builder-v2\Scripts\python.exe`; create it as described in Editor `tooling/local-demo/README.md` if missing). Use `unittest`, not pytest.
- Set `TEMP` and `TMP` as in the shared rules.

**Builder: what to build:**
1. **C-B1** in `brief_reader.py`:
   - `PARTS` values become tuples of accepted schema versions. `program` accepts v1 and v2. Add `story → owner-story.json / ('owner-story-v1',)`.
   - New `NARRATIVE = 'design-brief.md'` and `MAX_MD = 64*1024`.
   - Part `'narrative'`:
     - missing → `NOT_FOUND`;
     - too big or not UTF-8 → `BRIEF_INVALID`;
     - ok → `{'ok':True,'part':'narrative','bytes':n,'_text':md}`.
   - `brief_result` returns `TextContent(text=md)`, and `structured_content` without `_text`.
   - The allowed-parts message lists `index, narrative, profile, site, program, story, summary, snapshot`.
   - `index.parts` adds `narrative` and `story`.
   - `TOOLS['read_brief']` description: use the exact text in C-B1.
2. **C-B2** guide:
   - `INSTRUCTIONS_ADDON`: replace the sentence `If the owner prepared a design brief, call read_brief() first and follow read_guide('brief').` with **exactly** ` If the owner prepared a design brief, call read_brief('narrative') first, then follow read_guide('design-process').` Mind the spacing so the sentence boundaries stay as they are. The total stays at most 1800 characters.
   - `index.md`: add the `design-process` row after `brief`. Keep it at most 2048 bytes.
   - `brief.md`: the §Order first sentence and §Next change exactly as in C-B2. Keep it at most 8192 bytes.
   - New `design-process.md`:
     - At most 8192 bytes, **no** ```` ```json example: ```` blocks.
     - Six headings with the exact names and content listed in C-B2: 1 · Understand … 6 · Check and report.
     - A final **Avoid** paragraph.
     - It must name the concrete design moves: buffer zone, see-through fence, planting, overhangs/canopy on the hot facade, cross ventilation or a court, skylight/clerestory, an open living–kitchen line of sight. It must require that every modelled element traces to a move.
   - Every other guide topic must stay **byte-identical**.
3. **C-B3**: new `service/local_calls.py` with `log_local_call(tool, args, ok, nbytes, env=os.environ, now=None)`:
   - The date file and line format follow C-B3 exactly. The time zone is a fixed UTC+7 with milliseconds.
   - Never write returned content.
   - Swallow `OSError`.
   - Call it inside `register_addon_tools` from the `guide` and `brief` tool functions, right before returning. If it cannot go there, that is stop **S3**.
   - Do not touch `bridge.py`, `agent_relay.py`, `recorder.py`, `tools.py`, `mcp_http.py` or `owner_mcp.py`.
4. Tests **B1–B6**:
   - In `test_brief_reader.py`, write a minimal `design-brief.md` and `owner-story.json` into the temp root yourself; do not wait for WP-07. Cover:
     - narrative ok / missing / over 64 KiB / non-UTF-8;
     - program v2 accepted;
     - story ok;
     - narrative never contains an absolute path.
   - In `test_addon_guide.py`:
     - `TOPICS` + `'design-process'`;
     - rename the test text to "thirteen";
     - new `EXPECTED_INSTRUCTIONS`;
     - no example blocks in `design-process`.
   - New `test_local_calls.py`: line format, the date file name, `OSError` swallowed, no content in the log.
   - In `test_addon_protocol.py`: the stdio protocol test's tool count stays 11. Add a `read_brief('narrative')` call to the existing offline test.

**Builder acceptance:**
- `python -m unittest discover -s tests -p "test_*.py"`: the full suite is green. Report the count; the baseline at `54f50da` is 840 OK with 6 skipped.
- **CP2 scripted check (no LLM):**
  1. Use the official MCP stdio client the same way `test_addon_protocol.py` does.
  2. Set `SIBAMBO_LOCAL_RUN_ROOT` to `<WORKSPACE>\outputs\exp-onboard-v11\cp2\run` and `SIBAMBO_BRIEF_ROOT` to a fixture brief.
  3. Call `read_brief('narrative')` and `read_guide('design-process')`.
  4. Show that the two lines appear in `local-calls/<date>.jsonl`.
  5. Keep the script in the test suite or in `scratch`, and record the output path in your summary.

**Builder delivery:**
- Commits prefixed `SIB-EXP-ONBOARD-001 WP-08:`.
- A PR to `work/se-05/full-sync-20261113`, not merged.

**Editor PR**, opened after the Builder PR but tested against the Builder branch:
- In `guide-examples.test.ts`:
  - `TOPICS` + `'design-process'`;
  - the title count becomes "thirteen";
  - `expect(examplesOf('design-process')).toEqual([])`.
- Run locally with `SIBAMBO_BUILDER_ROOT=<your Builder worktree>`: `bun test apps/editor/unit/guide/guide-examples.test.ts`.
- **Required:** in `.github/workflows/mcp-modeling-wp10.yml`, change both Builder SHAs (`EXPECTED_BUILDER_SHA` and the checkout `ref`, both currently `54f50da…`) to your Builder PR **head** commit. Say in the PR body that the reviewer will re-pin them to the Builder merge commit after merging the Builder PR. Without this, cp10 fails.
- Nothing else in the Editor changes. Anything under `apps/editor/src/**` is scope drift.
- Open a PR to Editor SE-05, not merged.

**Stop conditions:** S3, S5, S6. Also stop if the instructions would exceed 1800 characters or a topic would exceed its byte limit. Stop and report; do not shorten other topics.

**Deliver:**
- The summary `…-WP08_v1.0.md`, with both PR links, test counts and the CP2 receipt path.
- A User Test Card: the agent's first calls should be `read_brief('narrative')` then `read_guide('design-process')`, and the owner can verify this in `<run root>\local-calls\`.
- Tell the reviewer the PR link(s); the reviewer sets Notion WP-08 to **Review** (do it yourself only if your session has Notion access).

---

## WP-09 — Launcher writes `.claude/settings.json`

### PROMPT

You are implementing **WP-09 of SIB-EXP-ONBOARD-001 v1.1** in `<WORKSPACE>\sibambo-editor`, under `tooling/local-demo/` only.

**Read first:**
1. `<DOCS>\AGENTS.md`: IMPLEMENT and PUSH.
2. The plan `<DOCS>\implementation-plan\MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EXP-ONBOARD-001_v1.1.md`, these sections:
   - **D9**;
   - **C-L1**;
   - test row **L1–L3**;
   - stop condition S2.
3. Code:
   - `tooling/local-demo/lib.mjs` (`syncPlayground`, the `update` helper, `buildAntigravityMcpConfig` as the pattern to follow);
   - `tooling/local-demo/launch.mjs` (argument parsing and the `syncPlayground` call);
   - `tooling/local-demo/README.md` §4;
   - `apps/editor/unit/launcher/{launcher-cp11,brief-root}.test.ts`.

**Setup.** Create the worktree `<WORKSPACE>\scratch\worktrees\exp-onboard-v11\wp-09` from Editor `origin/work/se-05/full-sync-20261113` at `2c4456a`, on branch `work/exp-onboard-v11/wp-09-agent-permissions`. Set `TEMP` and `TMP` as in the shared rules, then run `bun install`.

**What to build:**
1. `lib.mjs`:
   - New exported `buildClaudeSettings(existing)`. It returns `existing` with:
     - `enabledMcpjsonServers` = the union of the existing array and `["sibambo"]`;
     - `permissions.allow` = the union of the existing array and `["mcp__sibambo"]`.
     - Every other key is preserved.
     - Order: existing items first, new ones appended, no duplicates.
   - `syncPlayground({..., agentPermissions = true})`: when `clients` includes `claude-code` and `agentPermissions` is true:
     - read `<playground>/.claude/settings.json`. Missing → `{}`. Unparsable → push exactly the warning `Peringatan: .claude/settings.json tidak bisa dibaca, izin Sibambo tidak ditambahkan.` and leave the file untouched;
     - `mkdirSync('.claude', {recursive:true})`;
     - write through the existing `update()` helper with `JSON.stringify(merged, null, 2) + '\n'`, so that an unchanged file counts as `unchanged`.
2. `launch.mjs`:
   - The flag `--no-agent-permissions` (takes no value) passes `agentPermissions:false`.
   - Add it to the `--help` text in the same Indonesian style.
3. `README.md` §4 Claude Code: one paragraph saying that the launcher writes `.claude/settings.json` so that Claude Code does not ask permission for each Sibambo tool, and that `--no-agent-permissions` turns this off.
4. New test file `apps/editor/unit/launcher/agent-permissions.test.ts`:
   - **L1**: a new file is created with exactly the two keys.
   - **L2**: an existing file with other keys and other allow entries is merged and keeps them; re-running gives `unchanged`.
   - **L3**: an unparsable file is left byte-identical and the warning is emitted. With `agentPermissions:false`, nothing is written. Without the `claude-code` client, nothing is written.
   - Use the `withWorkspaceTmp` pattern from `brief-root.test.ts`.
   - Update the `written` counts in existing launcher tests only where the new file legitimately changes them.

**Not to touch:**
- `apps/editor/src/**`.
- Global or user Claude settings.
- Any `--dangerously-skip-permissions` or `--permission-mode` usage.

**Acceptance:** `bun test ./apps/editor/unit/launcher` and `bun run check`, both green.

**Stop conditions:** S6 (SE-05 moved with conflicts in `tooling/local-demo`). S2 is the owner's runtime gate; just note it in the User Test Card.

**Deliver:**
- Commits prefixed `SIB-EXP-ONBOARD-001 WP-09:`.
- A PR to Editor SE-05, not merged.
- The summary `…-WP09_v1.0.md`.
- A User Test Card: restart the launcher, check that `<WORKSPACE>\playground\.claude\settings.json` exists, and confirm that Claude Code started in the playground does not ask permission per `sibambo` tool. Report it if Claude Code still asks (S2).
- Tell the reviewer the PR link(s); the reviewer sets Notion WP-09 to **Review** (do it yourself only if your session has Notion access).

---

## WP-10 — Setup screen + Execute (launch Claude Code from the app)

### PROMPT

You are implementing **WP-10 of SIB-EXP-ONBOARD-001 v1.1** in `<WORKSPACE>\silabs-generator`. This WP is **high risk** because it spawns processes. Follow the contracts exactly; any deviation is a stop.

**Read first:**
1. `<DOCS>\AGENTS.md`: IMPLEMENT, PUSH, and "Owner-driven MCP testing".
2. The plan `<DOCS>\implementation-plan\MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EXP-ONBOARD-001_v1.1.md`, these sections:
   - **D6, D7, D8, D10, D11**;
   - **C-A1, C-A2, C-A3**;
   - Invariants 3–5 and 8;
   - Edge Cases (all rows about Claude, Editor, paths, double Execute);
   - test rows **T7–T10, P2**;
   - CP3;
   - stop conditions **S1, S4**.
3. Code:
   - `src/lib/server/{paths.ts, storage.ts, http.ts}` (C: refusal pattern, `BRIEF_ID`, how active.json is read);
   - `src/routes/+page.svelte`, `+layout.svelte`, `ringkasan/+page.svelte` (`AGENT_LINE`, `start()`, Salin kalimat);
   - the existing API route style under `src/routes/api/brief/`.

**Setup.** Create the worktree `<WORKSPACE>\scratch\worktrees\exp-onboard-v11\wp-10` from `origin/main`, on branch `work/exp-onboard-v11/wp-10-execute`. Set `TEMP` and `TMP` as in the shared rules, then run `bun install`.

**Step 1: probe P-C1 (before any code).**
1. Run `claude --version` and `claude auth status` while logged in. Record the exit code and stdout.
2. The logged-out run: ask the owner to do it, or record it as "pending owner".
3. Write both to `<WORKSPACE>\outputs\exp-onboard-v11-probes\2026-12-DD\p-c1.txt`.
4. If the CLI lacks a positional prompt or `auth status`, that is stop **S1**.
5. If the exit codes do not differ between the two states, the login row uses `'unknown'` (amber) as C-A1 says, and Execute is not blocked by it.

This probe is a CLI status check, not an LLM run. Do **not** start a Claude session.

**Step 2: build C-A1, C-A2, C-A3 exactly.**
1. New `src/lib/server/agent.ts`:
   - `resolveClaude`, `claudeVersion`, `claudeLoggedIn`, `stackUp` (TCP 8765 + 5175, 800 ms each), `mcpLinked`, and `status()`. `status()` is memoised for 10 s; `fresh` bypasses the cache.
   - Config env `SILABS_PLAYGROUND` and `SILABS_EDITOR_ROOT`, with the defaults from C-A1 and C: refusal as in `paths.ts`.
   - All spawn, TCP and fs calls go through an injectable dependency object so T7 can fake them.
   - `SILABS_FAKE_AGENT=1`: the status comes from a fixture, and spawn is replaced by a recorder that writes `<briefRoot>/.launch/fake-spawn.json`. P2 depends on this.
2. New `src/lib/server/launchScripts.ts`:
   - `safePath` uses the D11 regex `^[A-Za-z]:\\[^"%^&|<>!\r\n]*$`; failure → `LaunchError(422, "Path folder mengandung karakter yang tidak didukung")`.
   - `writeScript` → `<briefRoot>/.launch/<name>.cmd`: CRLF, ASCII only, atomic.
   - The three scripts are **byte-exact** as in C-A2: `run-claude-<briefId>.cmd`, `start-editor.cmd`, `login.cmd`.
   - The first message is exactly the D7 ASCII text: `Baca brief SILABS dengan read_brief('narrative'), lalu ikuti read_guide('design-process') sampai rumahnya selesai di Editor Sibambo.`
   - Never put request strings into a script, except the validated `briefId`.
3. Spawning, exactly D6: `spawn('cmd.exe', ['/k', scriptPath], { cwd, detached: true, stdio: 'ignore', windowsHide: false }).unref()`. **Do not** use `start`, `wt.exe`, `shell:true`, `--dangerously-skip-permissions`, `--permission-mode` or `-p`.
4. New `src/routes/+layout.server.ts`. Its `load` returns the per-process token: 32 hex characters from `crypto.randomBytes(16)`, generated once at module load.
5. New routes `src/routes/api/agent/{status,login,start-editor,launch}/+server.ts`:
   - **POST only.** Header `x-silabs-token` must equal the token **and** `Origin` must be `http://127.0.0.1:5176` or `http://localhost:5176`. Otherwise return 403 and spawn nothing.
   - Status codes per C-A2:
     - start-editor with the stack already up → 409 "Editor sudah menyala.";
     - launch: inactive brief → 409; not ready → 412 with the status body; ok → 202 `{launchedAt}`;
     - non-Windows → 501.
6. New `src/routes/siapkan/+page.svelte`: four rows with their actions and the exact Indonesian copy from C-A3, a **Periksa lagi** button, and handling of `?next=launch&brief=<id>` with a **Mulai desain sekarang** button.
7. Beranda: add step 0 with a green or red dot from `status`.
8. Ringkasan `start()`:
   - save summary → activate → if ready, launch, then show the `launched` state with the exact message and the Editor link; otherwise navigate to `/siapkan?next=launch&brief=<id>`.
   - Move `AGENT_LINE` / Salin kalimat into a collapsed `<details>` "Pakai agent lain (Codex / Antigravity)".
   - Use existing styles; the visual design is WP-11.
9. README: setup, Execute, and "satu jendela = satu sesi agent".

**Step 3: tests.**
- **T7**: `unit/agent.test.ts`, every status combination; `ready` is false when any of claude/stack/linked is false.
- **T8**: `unit/launchScripts.test.ts`, byte-exact CRLF scripts for sample paths; `&` and `é` give 422.
- **T9/T10**: `unit/agentApi.test.ts`:
  - valid token, Origin, active brief and ready → spawn called once with the exact D6 arguments;
  - missing token → 403; wrong Origin → 403; inactive → 409; not ready → 412; stack up for start-editor → 409;
  - spawn is **never** called in any negative case.
- **P2**: `tests/execute.spec.ts` with `SILABS_FAKE_AGENT=1`:
  - finish a persona, press Mulai desain → the "sedang bekerja" state shows and `fake-spawn.json` names the run-claude script;
  - with the not-ready fixture → redirect to `/siapkan` and no fake-spawn file.
- Never spawn a real Claude in any test.

**Coordination with WP-06:**
- WP-06 adds one textarea to `ringkasan/+page.svelte`.
- When WP-06 merges, rebase onto `main` and keep both changes. Its textarea stays; your `start()` changes stay.
- Do not ask for your PR to be merged before WP-06 is merged.

**Not to touch:**
- story, program, designBrief and storage `activate` internals (WP-06/07).
- Builder and Editor repos.
- v1 schemas.
- Visual redesign.

No new runtime dependencies for process control; use Node `child_process`, `net` and `crypto` only.

**Acceptance (CP3):** `bun run check`, `bun test ./unit` (T7–T10), `bunx playwright test` (P2), and the P-C1 receipt file exists.

**Stop conditions:**
- **S1**: the CLI lacks the needed commands.
- **S6**: conflicts.
- Any need to deviate from the D6 spawn call or the D10/D11 guards.

Stop and report. **S4** (no visible console) is the owner's M3 gate; do not try `start` or `wt` variants.

**Deliver:**
- Commits prefixed `SIB-EXP-ONBOARD-001 WP-10:`.
- A PR to `main`, not merged.
- The summary `…-WP10_v1.0.md` with the P-C1 path.
- A User Test Card for **ONB-M3**:
  - from a fresh boot, open `http://127.0.0.1:5176`, go to Siapkan, and press Nyalakan Editor and Login if they are red;
  - finish a brief and press Mulai desain;
  - expected: a console window opens, Claude Code starts in the playground, and the `local-calls` file shows `read_brief` narrative first;
  - report: whether a console opened (S4) and whether Claude Code asked per-tool permissions (S2).
- Tell the reviewer the PR link(s); the reviewer sets Notion WP-10 to **Review** (do it yourself only if your session has Notion access).

---

## Reviewer checklist (for whoever merges)

- Merge order:
  - silabs-generator: WP-06 → WP-07 → WP-10 (WP-10 rebased after WP-06).
  - Builder WP-08, then re-pin the Editor cp10 to the Builder merge commit on the WP-08 Editor PR before merging it.
  - WP-09 is independent.
- Before each merge: compare the diff against the plan's Expected Final Diff. Anything under Editor `apps/editor/src/**`, Builder relay/recorder files, a v1 schema, or an LLM SDK is a reject.
- After WP-06+07: CP1. After WP-08+09: CP2. After WP-10: CP3. Then WP-11 (UI, not for lower-capability models) and the owner gates ONB-M1/M2/M3.

## Appendix A — Owner's Cibodas text (source for persona `demo-cibodas`, C-P1)

This is the owner's own test prompt from 9 Dec 2026, verbatim. The opening request sentence ("Tolong buatkan desain denah dan model rumah 1 lantai berdasarkan hasil riset lapangan dan kebutuhan kami berikut.") is **not** part of any story entry. Copy the three paragraphs byte-for-byte into the story entries:

- `lokasi` = paragraph 1
- `program` = paragraph 2
- `profil` = paragraph 3

**Paragraph 1 (lokasi)**

```text
Lahan berada di kawasan permukiman padat di Kecamatan Cibodas, Kota Tangerang, dengan ukuran tapak 8 × 12 meter (96 m²) pada posisi hook (sudut) yang menghadap ke arah barat daya. Jalan lingkungan di sisi depan memiliki lebar 4 meter dengan lalu lintas sepeda motor warga yang cukup aktif pada pagi dan sore hari, sementara sisi samping berbatasan dengan gang pejalan kaki selebar 1,5 meter. Kondisi kontur tanah relatif datar dengan struktur tanah lempung merah padat bekas kebun pekarangan, serta muka air tanah dangkal di kedalaman sekitar 1,8 meter. Berdasarkan pengamatan mikroklimat setempat, suhu udara siang hari berkisar antara 33°C hingga 35°C dengan paparan radiasi matahari sore yang cukup menyengat di fasad barat daya, hembusan angin dominan bergerak dari arah barat laut menuju tenggara pada sore hari namun sebagian terhalang deretan rumah dua lantai di seberang jalan, dan tingkat kebisingan lingkungan berada pada kategori sedang akibat aktivitas warga sekitar sehingga tapak membutuhkan penyangga termal sekaligus akustik di sisi depan dan samping.
```

**Paragraph 2 (program)**

```text
Untuk program ruangnya, kami menginginkan hunian 1 lantai yang ringkas namun terasa lega untuk keluarga muda dengan satu anak balita. Area depan difungsikan sebagai carport untuk satu mobil kecil sekaligus teras transisi yang terlindung dari tampias hujan, dilanjutkan dengan ruang tamu yang menyatu secara open-plan dengan ruang keluarga seluas kurang lebih 4 × 4,5 meter, serta area makan keluarga di sebelahnya yang terhubung langsung dengan dapur bersih agar alur penyajian makanan dan pengawasan anak tetap mudah dilakukan dalam satu pandangan. Untuk zona privat, dibutuhkan dua kamar tidur yang terdiri dari kamar tidur utama berukuran 3,5 × 3,5 meter dan kamar tidur anak berukuran 3 × 3 meter dengan satu kamar mandi bersama yang posisinya mudah diakses dari area tengah maupun kamar tidur, serta area servis terbuka di bagian paling belakang lahan untuk tempat mencuci, menjemur pakaian, dan taman kecil sebagai jalur sirkulasi udara silang serta pencahayaan alami bagi area dapur dan kamar.
```

**Paragraph 3 (profil)**

```text
Secara pribadi dan keseharian, setelah seharian bekerja di jalanan Tangerang yang macet, berisik, dan panas, saya ingin begitu membuka pintu rumah rasanya langsung adem dan terputus dari keramaian luar. Saya juga agak cemas kalau anak balita saya bisa langsung lari ke arah jalan motor, jadi saya butuh rasa aman bahwa batas antara ruang bermain anak dan jalan luar terlindungi dengan baik tanpa membuat rumah terasa seperti penjara yang tertutup rapat. Selain itu, saya dan pasangan paling tidak betah berada di ruangan yang silau kena matahari sore atau terasa pengap seperti lorong sempit—kami lebih suka cahaya alami yang lembut dan teduh, di mana kami bisa duduk santai di ruang keluarga sambil tetap merasa terhubung satu sama lain meskipun salah satu sedang memasak di dapur dan yang lain menemani anak.
```

## Revision history

- v1.0 (2026-12-09): initial prompts for WP-06…WP-10 after CP0.
- v1.1 (2026-12-09): portable for any team machine after Nazar's agent stopped (docs not on its machine). Adds Machine setup, the `<WORKSPACE>`/`<DOCS>` placeholders, the remote docs copy in `silabs-generator/docs/sibambo-workspace`, a reviewer-handles-Notion rule, and summary placement in PRs. Contracts unchanged.
