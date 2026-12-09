# IMPLEMENTATION REVIEW — SIB-EXP-ONBOARD-001 v1.0 · Brief→agent quality, copy-paste flow, UI · plus alignment check of SIB-EDITOR-DETAIL-001 (Neon) and Jarwo's fixes

| Field | Value |
|---|---|
| Review ID | **SIB-EXP-ONBOARD-001** (cross-checks SIB-EDITOR-DETAIL-001, SIB-MCP-MODELING-001 O-4/SE-05) |
| Version | 1.0 |
| Date | 2026-12-09 16:35, Asia/Jakarta |
| Author | Claude Opus 5.5 (`claude-opus-5-5`), Claude Code desktop, owner Kais. Eligible: named in workspace `AGENTS.md` REVIEW author list. No subagents. |
| Scope | (1) Owner findings of 2026-12-09 on the onboarding → `read_brief` → Claude Code flow. (2) Gemini 4 Neon's IMPLEMENT output for SIB-EDITOR-DETAIL-001 WP1+WP2. (3) Jarwo Eddy Wicaksono's open Editor fixes (O-4 and reconnect). |
| Governing plan / summary | [Plan SIB-EXP-ONBOARD-001 v1.0](../implementation-plan/MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EXP-ONBOARD-001_v1.0.md) · [Summary v1.0](../implementation-summary/IMPLEMENTATION_SUMMARY_2026-12-09_SIB-EXP-ONBOARD-001_v1.0.md) · [Plan SIB-EDITOR-DETAIL-001 v1.0](../implementation-plan/MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EDITOR-DETAIL-001_v1.0.md) · [Summary (Neon) v1.0](../implementation-summary/IMPLEMENTATION_SUMMARY_2026-12-09_SIB-EDITOR-DETAIL-001_v1.0.md) |
| Supersedes | — (first review of this topic) |
| Fix handoff | [MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EXP-ONBOARD-001_v1.1](../implementation-plan/MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EXP-ONBOARD-001_v1.1.md) |

**Revision history**
- v1.0 (2026-12-09): first review.

---

## 1. Gate verdict

| Item | Verdict |
|---|---|
| SIB-EXP-ONBOARD-001 v1.0 as a product | **FAIL — REVISE / PLAN REQUIRED.** Technical WPs pass their own tests, but the user outcome is worse than a plain prompt, the hand-off is copy-paste, and the UI is rejected by the owner. A new plan version (v1.1) is required; IMPLEMENT must not patch this ad hoc. |
| SIB-EDITOR-DETAIL-001 WP1 (Neon) | **Technical PASS, process finding.** Code matches D1–D6; automated gates are credible. PR #42/#102 were merged into SE-05 **before** owner gates M1/M2 ran, while the summary still says "not merged". |
| SIB-EDITOR-DETAIL-001 WP2 (Neon) | **PASS as evidence.** EV1–EV3 receipts exist and answer the questions PLAN v1.1 needs. |
| Jarwo O-4 fix | **Not reviewable yet:** branch exists, no PR. |
| Jarwo reconnect fix (#41) | **Not reviewed:** draft, 3 commits behind SE-05. |

---

## 2. Owner findings (2026-12-09) and evidence

### F1 — P0 · A plain prompt produces a more creative house than the full system

**Owner evidence.** Image 1 (system: onboarding → `read_brief` → Claude Code) is a stacked two-storey box with two flat canopies. Image 2 (plain prompt, older build) has a street fence, planters, a shaded front buffer, skylight clerestory, varied roof heights and coloured walls — the design *responds* to the brief text (noise buffer, child safety, afternoon sun, cross ventilation).

**What I verified.**
- Active brief `b-20261209-161040-e3b2` (`D:\projects\sibambo\outputs\silabs-briefs\`): profile path `quick`; **site `status: skipped`**; program 2 floors, 13 rooms, interior 68.4 m², bedrooms 12 m² and 9 m², bath 2.4 m²; budget `unchecked`.
- The brief contains **no sentence in the owner's own words**. Stage 1 has one free-text row (F3, ≤ 500 chars) and only on the full path. Everything else is slugs (`"sejuk"`, `"teduh-akrab"`, `"masing-masing-di-kamar"`) and numbers.
- Session `claude-code-161529-4ab17883` (`outputs\mcp-sessions\2026-12-09\`): 14 recorded calls (`describe_scene` 2, `edit_model` 4, `model_ops` 3, `query_region` 2, `check_model` 1, `get_floor_plan` 2). `read_brief` and `read_guide` are answered locally in the stdio process and **are not recorded**, so we cannot prove from the recording which parts of the brief the agent read.
- Builder guide `brief.md` §Next: "Design with `edit_model` … then verify". There is no design step between reading and modelling.

**Root cause (ranked).**
1. **The brief throws away the story.** The plain prompt gave ~600 words of situation and feeling ("begitu buka pintu langsung adem", "takut anak lari ke jalan motor", "tidak betah silau matahari sore"). The wizard turns this into ~15 slugs. An LLM designs from intent and tension; slugs give it neither. This is a format defect, not an agent defect.
2. **The guide tells the agent to comply, not to design.** `brief.md` is a list of labels and limits; "Next" jumps to `edit_model`. With a checklist and a room list, the cheapest correct answer is "stack the rooms in boxes". No phase asks for site response, a concept, or elements that express the concept.
3. **The program is under-sized and over-specified.** Default S/M sizes (bedroom 9–12 m², bath 2.4 m², total 82 m²) and a fixed room list make a small compact box the obvious answer. The owner cannot type exact dimensions (the plain prompt said 4 × 4.5, 3.5 × 3.5, 3 × 3).
4. **Site skipped = no context at all.** When the map is skipped there is no other way to say "hook lot, faces south-west, 4 m road, 1.5 m gang, noisy, hot afternoon". The plain prompt had all of that.
5. **The test was not controlled.** The two images come from different inputs (1 floor vs 2 floors, site given vs skipped) and different builds. The conclusion "system is worse" is still right for the owner's real use, but v1.1 needs a fixed comparison case (the Cibodas text) to measure progress.

### F2 — P0 · Copy-paste hand-off is not acceptable

**Verified.** `silabs-generator/src/routes/ringkasan/+page.svelte` line 9: `AGENT_LINE = 'Panggil read_brief() lalu desain rumah sesuai brief.'` with a **Salin kalimat** button (line 120). The owner must: start the Editor launcher in a terminal, open another terminal in the playground, start `claude`, approve MCP, paste. Five manual steps across two apps and two terminals.

**Required outcome (owner):** one **Execute** button that starts Claude Code with the brief, after a one-time **Claude Code setup** screen at the start of onboarding.

**Feasibility checked on this machine.** `claude` 2.1.340 at `C:\Users\<owner>\.local\bin\claude`; it accepts a positional `[prompt]`, `--append-system-prompt-file`, `--mcp-config`, `--strict-mcp-config`, `--permission-mode`, `--settings`, and `claude auth status`. `wt.exe` is present. The Editor launcher already writes `<playground>/.mcp.json` with `SIBAMBO_BRIEF_ROOT`. So a local server can start a visible Claude Code session in the playground with a fixed, server-built command line. No new MCP surface is needed.

### F3 — P1 · The UI is weak

**Verified (screenshots of `http://localhost:5176`).** Plain 640 px column, default form controls, green full-width button, a home page that is a form plus a list of brief IDs (`b-20261209-…` shown to the owner), and a Ringkasan page of ~30 identical rating cards (*Benar / Perlu dibetulkan / Salah*) one per signal. There is no sense of "a house is being described": no visual of the brief, no picture of the lot, no progress overview, technical IDs exposed. v1.0 marked visual quality as manual gate M3; the owner has now failed it.

### F4 — P2 · Process gaps found during the review

- `read_brief` / `read_guide` calls are invisible in session recordings (see F1), so owner testing of "did it read the brief?" is guesswork.
- Builder PR #103 and Editor PR #43 (v1.0 WP7/WP8) are still **open**; the owner is running from worktrees.

---

## 3. Neon output — SIB-EDITOR-DETAIL-001 (alignment check)

Executor: Gemini 4 Neon (High). Evidence read: Neon's summary, the plan, PR state, branch heads.

| # | Finding | Severity | Evidence |
|---|---|---|---|
| N1 | WP1 code and golden handling match D1–D5: only G8 re-pinned in both hash files with the D5 note; G1/G4 unchanged; plan/perception/topology tests untouched and green (739 pass, 3 skip, 0 fail; `bun run check` clean; Builder `test_addon_guide` 10/10). | info | Neon summary §Test Suites |
| N2 | **Merged before owner gates.** Editor #42 (merge `8b5ad81`) and Builder #102 (merge `ff22d61`) are in SE-05, but M1 (closed leaf in 3D/plan) and M2 (old docs keep open doors until edited) have not run. The summary still says "PRs opened (not merged)". The SE-05 branch is not main, so the risk is contained, but the record is wrong. | P2 process | `gh pr list`; Neon summary header |
| N3 | `tests/agent-addon.spec.ts` (Playwright) not run because the worktree's sibling folder was named `builder`, not `sibambo-bomc-builder`. Now that the code is merged, it can be run from the main checkout. | P2 | Neon summary §Unverified |
| N4 | WP2 data that PLAN v1.1 (WP3 arch v3) must use: `MAX_ARCH_BYTES` 512 KiB is the binding limit (fails at 32×16 KiB, 16×32 KiB, 9×60 KiB); `arch-module-v2` `elements maxItems 128`; raw string codec round-trips 4 MiB byte-equal (write 156 ms, reopen 50 ms); Rooms and Benchmark read v2 and a v3-shaped file with identical geometry; `model-viewer` has no BOMC reader; per-module face budget 4096 makes faces the bottleneck: ~63 "professional" doors or 64 windows per module. | info → PLAN input | `outputs\editor-detail-evidence\2026-12-09\ev1.json`, `ev2-consumers.md`, `ev3.json` |
| N5 | WP3 stayed blocked as the plan requires. Correct. | info | — |

**Alignment decision.** Neon owns the **Editor track** (two-step integration, step 1). The next Editor plan (SIB-EDITOR-DETAIL-001 v1.1, WP3 arch v3) must start **after** Jarwo's O-4 fix is merged, because O-4 changes `apps/editor/src/lib/arch/perception.ts` and `authoring/model-tools.ts`, which arch v3 will also touch (type ids in perception).

## 4. Jarwo's work (alignment check)

| Branch | State | Files | Note |
|---|---|---|---|
| `fix/wp12-o4-exterior-wall-selection` (commit 2026-12-09 15:33) | **no PR**, 1 ahead / 3 behind SE-05 | `arch/perception.ts` (+67), `authoring/model-tools.ts` (+40), golden `unit/arch/golden/t-p2-elements.txt`, new `unit/arch/o4-managed-selection.test.ts` | This is the O-4 fix the Notion tracker said "not found on GitHub". Must be rebased on `8b5ad81` (includes Neon's G8 re-pin; different files, low conflict risk), opened as a PR, reviewed, then owner re-test O-4. |
| `fix/se05-addon-auto-reconnect` = Editor #41 | draft, 2 ahead / 3 behind | `agent/agent-link.ts`, `mcp/draft-client.ts`, `AgentPanel.svelte`, tests | Independent of arch. Rebase, review, owner re-test reconnect. |

Owner decision of 2026-12-09 ("live MCP that works is enough") stands; these two fixes are still worth merging because O-4 affects how agents and the owner select walls, which the creative-detail work depends on.

---

## 5. Verified tests and limits

- Read-only inspection of files, briefs, recordings, git refs and PRs; screenshots of the running onboarding app. No code changed, no test suite re-run by this review.
- I did not run an LLM client (owner-only rule). The creativity verdict rests on the owner's two images plus the brief/recording evidence above.

## 6. Fix handoff (to PLAN v1.1, not to IMPLEMENT directly)

1. Brief keeps the owner's own words per stage and a site-facts form usable without the map; rooms accept exact dimensions (F1.1, F1.3, F1.4). Floors already default to 1 (`tahap-3/+page.svelte` line 22); the owner chose 2 in this test, so no change there.
2. The app compiles one readable **design brief** document (deterministic, no LLM) served by `read_brief('narrative')` and read first (F1.1).
3. A Builder guide topic **`design-process`** makes the agent analyse, propose a concept and express it in elements before and while modelling (F1.2).
4. A fixed comparison case (Cibodas) as a persona + an automated retention test: every fact in the case text must reach the narrative (F1.5).
5. Setup screen + **Execute** button that starts Claude Code in the playground (F2).
6. UI rebuild with a concrete layout spec; owner visual gate (F3).
7. Local add-on calls recorded (F4).
8. Merge order: Builder #103 → Editor #43 → v1.1 WPs; Editor track: Jarwo O-4 + #41 → Neon PLAN v1.1 WP3.

## 7. Unresolved claims

- Whether the new brief + `design-process` actually beats the plain prompt is an **owner-run** comparison (manual gate in plan v1.1). No automated check can prove it.
- Antigravity/Codex "Execute" is out of scope for v1.1 (copy fallback kept).
