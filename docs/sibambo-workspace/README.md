# Sibambo workspace docs: main project (SIB-EXP-ONBOARD-001)

**24 Des — SIB-BOMC-UP-AXIS-001 v1.0 (Editor dan Benchmark merged, Rooms menunggu CI):** [review](implementation-review/IMPLEMENTATION_REVIEW_2026-12-24_SIB-BOMC-UP-AXIS-001_v1.1.md) · [summary](implementation-summary/IMPLEMENTATION_SUMMARY_2026-12-24_SIB-BOMC-UP-AXIS-001_v1.1.md) · [PLAN](implementation-plan/MASTER_IMPLEMENTATION_PLAN_2026-12-24_SIB-BOMC-UP-AXIS-001_v1.0.md): file buatan Editor berdiri tegak di Rooms, Benchmark, dan pembaca BOMC lain; file lama ikut tegak tanpa disimpan ulang. Tiga WP paralel (Editor, Rooms, Benchmark).

This folder is a **remote copy** of the owner's local workspace docs, so that every implementer can read the plans from GitHub or from a `silabs-generator` checkout. The master copy lives in the owner's workspace (`D:\projects\sibambo\docs\`). When the two differ, the owner's copy wins, and the reviewer re-syncs this folder.

**Umbrella plan (22 Dec 2026, PROPOSED):** [SIB-EDITOR-REMAKE-001 v1.3](implementation-plan/MASTER_IMPLEMENTATION_PLAN_2026-12-22_SIB-EDITOR-REMAKE-001_v1.3.md). New in v1.3: the agent makes the floor plan, the owner edits it, the app builds a fast 3D without an agent, and "Percantik dengan AI" is optional. [Feature inventory](research/SKETCHUP_FEATURE_INVENTORY_2026-12-22_v2.0.csv).

**Merged to the SE-05 branches (23 Dec):** faster edits, `render_view` pictures for the agent and 13 textures. [Summary](implementation-summary/IMPLEMENTATION_SUMMARY_2026-12-23_SIB-AI-ENABLE-001_v1.1.md), [plan](implementation-plan/MASTER_IMPLEMENTATION_PLAN_2026-12-22_SIB-AI-ENABLE-001_v1.0.md). Alvin: do not build `render_view` or textures again.

**Start here:** open the prompt with your name.
- [Jarwo](implementation-plan/HANDOFF_PROMPT_2026-12-22_SIB-EDITOR-REMAKE-001-JARWO-TEST_v1.0.md): testing every work package; replaces the 21 December prompt
- [Alvin](implementation-plan/HANDOFF_PROMPT_2026-12-22_SIB-MCP-DEPTH-001-ALVIN_v1.2.md): three small SILABS fixes, Execute, Editor page split, then tools, viewport and agent; replaces v1.1
- [Nazar](implementation-plan/HANDOFF_PROMPT_2026-12-22_SIB-EDITOR-UX-001-NAZAR_v1.1.md): UI design, with the [SILABS UI brief](research/SILABS_UI_BRIEF_UNTUK_NAZAR_2026-12-21.html) (download, then open in a browser)

**Alvin, already done (22 Dec):** the three small SILABS fixes, the Execute integration and the flip/rotate guide were completed on Kais's request. See the [review](implementation-review/IMPLEMENTATION_REVIEW_2026-12-22_READY-WP-07-10-31_v1.0.md); do not redo them. SILABS PRs 4 and 2 are merged; next is the owner test of a real launch (ONB-M3).

The 9 December WP-06…WP-10 prompts are history; their **Machine setup** section still applies.

| Folder | Contents |
|---|---|
| `AGENTS.md` | Workspace rules (PLAN → IMPLEMENT → REVIEW, PUSH, owner-driven MCP testing). Paths `D:\projects\sibambo\…` mean `<WORKSPACE>\…` on your machine. |
| `implementation-plan/` | **Current plan:** `MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EXP-ONBOARD-001_v1.1.md` (FROZEN). v1.0 is kept for history. Handoff prompts WP-06…WP-10 (v1.1 current), the Neon realignment handoff, and the Editor-detail plan v1.0 (Neon track context). |
| `implementation-review/` | Review v1.0 (why v1.1 exists: owner findings F1–F4, Neon N1–N5) and the WP-05 receipt (CP0 closed). |
| `implementation-summary/` | Summaries. silabs-generator WPs commit theirs here in their PR. |
| `research/` | WP0 research for stages 1–3 (question catalogue, site, program), referenced by plan v1.0. |

Copy notes:
- One local user path (`C:\Users\<owner>\…`) is redacted. Nothing else differs from the owner's copy.
- Links to documents not copied here, such as the Evolution plan named in `AGENTS.md`, are out of scope for this project.

Tracker: the owner's Notion "Main Project · SIB-EXP-ONBOARD-001 v1.1 — WP-01…WP-12". If you have no Notion access, report your status to the reviewer.
