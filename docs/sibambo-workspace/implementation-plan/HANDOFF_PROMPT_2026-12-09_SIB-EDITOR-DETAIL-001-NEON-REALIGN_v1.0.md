# HANDOFF — Neon realignment (Editor track) · 2026-12-09

| Field | Value |
|---|---|
| For | Gemini 4 Neon (Editor track owner + main independent reviewer) |
| From | Claude Opus 5.5 (`claude-opus-5-5`), REVIEW/PLAN author, owner Kais |
| Governing | [Review SIB-EXP-ONBOARD-001 v1.0](../implementation-review/IMPLEMENTATION_REVIEW_2026-12-09_SIB-EXP-ONBOARD-001_v1.0.md) §3 · [Plan SIB-EXP-ONBOARD-001 v1.1](MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EXP-ONBOARD-001_v1.1.md) §Work Packages Step 1 · [Plan SIB-EDITOR-DETAIL-001 v1.0](MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EDITOR-DETAIL-001_v1.0.md) |
| Notion | SIB-EXP-ONBOARD-001 v1.1 · WP Tracker (rows WP-01…WP-12) |

## 1. What you did well (keep)

WP1 closed door leaf and WP2 evidence match the frozen plan: only G8 re-pinned with the D5 note, G1/G4 untouched, plan/perception/topology tests unchanged and green, WP3 left blocked, consumer repos untouched, receipts on D:. EV1–EV3 data is exactly what PLAN v1.1 needs.

## 2. What must be corrected (WP-03)

1. **Status record is wrong.** Editor #42 (merge `8b5ad81`) and Builder #102 (merge `ff22d61`) are merged into SE-05. Your summary v1.0 says "not merged". Write `IMPLEMENTATION_SUMMARY_2026-12-09_SIB-EDITOR-DETAIL-001_v1.1.md` (Supersedes v1.0) with the merge SHAs.
2. **Merged before owner gates.** M1 (closed leaf in 3D, plan unchanged) and M2 (old document keeps open doors until its module is edited) are still open. Record them as `pending owner` in v1.1, ask Kais to run them, then add the results. Do not write PASS before Kais reports.
3. **`tests/agent-addon.spec.ts` not run.** Run it now from the main checkout at the SE-05 tip (sibling folder name problem no longer applies). Record the result in v1.1.
4. Rule going forward: a PR is not merged by the implementer and not before the owner gates the plan names, unless Kais explicitly says so for that PR (Projects rule 28 Nov).

## 3. Order with Jarwo (do not overlap files)

- **WP-01 (Jarwo):** O-4 fix on `fix/wp12-o4-exterior-wall-selection` touches `apps/editor/src/lib/arch/perception.ts`, `authoring/model-tools.ts`, golden `unit/arch/golden/t-p2-elements.txt`. It is 3 commits behind SE-05 and has no PR. **You review it** when Jarwo opens the PR.
- **WP-02 (Jarwo):** #41 reconnect. You review it.
- **WP-04 (you, planner):** start PLAN SIB-EDITOR-DETAIL-001 v1.1 (WP3 arch v3) **only after WP-01 is merged**. Until then do not edit `perception.ts` or `model-tools.ts`.

## 4. What PLAN v1.1 (arch v3) must also serve — alignment with the onboarding track

The owner's main finding today: the system's house is less creative than a plain prompt. Part of the fix is on the agent side (`design-process` guide, story brief). The other part is yours: the agent must be **able** to model the moves the brief asks for. The plain-prompt house used a street fence, planters/garden beds, front canopies, roof height changes, clerestory windows and coloured wall materials. In PLAN v1.1 decide, using EV1–EV3:

1. Which of these become typed arch elements or library types first (suggested priority: fence/railing, canopy/overhang, planter, skylight/clerestory, roof variants), and which stay freeform (`model_ops`).
2. How they fit the limits you measured: `MAX_ARCH_BYTES` 512 KiB, `elements maxItems 128`, 4096 faces per module (≈ 63 detailed doors or 64 windows per module), consumers Rooms/Benchmark read v2 and v3-shape files, `model-viewer` has no reader.
3. How the agent sees them (`describe_element`, `get_floor_plan`, perception) so `design-process` step 6 "goal → design move → where in the model" can point to real element ids.
4. Guide text for these elements in the Builder add-on (topic names must not collide with the new `design-process` topic from WP-08).

## 5. Your reviewer duties in the onboarding track

- Review Builder #103 then Editor #43 (WP-05). Merge only under the reviewer-merge rule (verdict for exact head SHA, all required checks green).
- Review WP-06…WP-10 PRs. If you implement WP-11 (UI rebuild, not safe for lower-capability models — you qualify), another capability-eligible reviewer reviews it.

## 6. Report back

Summary v1.1 link, agent-addon.spec result, M1/M2 status as Kais reports it, review verdicts with exact head SHAs, and when WP-01 merges, the PLAN v1.1 file link.
