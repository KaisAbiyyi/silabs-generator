# MASTER IMPLEMENTATION PLAN — SIB-EDITOR-DETAIL-001 v1.0 · Editor detail: pintu tertutup di 3D (E-1) + bukti fondasi metadata v3 (E-2 evidence)

| Field | Value |
|---|---|
| ID | **SIB-EDITOR-DETAIL-001** |
| Version | **1.0** |
| Date | 2026-12-09 13:10, Asia/Jakarta |
| Author | Claude Opus 5.5 (`claude-opus-5-5`), Claude Code desktop session for owner Kais. Eligibility: Claude Opus 5.5 is named in the workspace `AGENTS.md` list of eligible PLAN authors. No subagents were used. |
| Status | **WP1 and WP2: FROZEN — SAFE FOR LOWER-CAPABILITY EXECUTION.** **WP3 (arch v3 library): `blocked → PLAN v1.1`** until the WP2 evidence returns. Stages E-3…E-6 are roadmap only. |
| Scope | Editor `apps/editor/src/lib/arch/elements.ts::openingInserts` (door leaf), its tests and the two pinned G8 digests; one sentence in Builder guide `openings.md`; three bounded evidence probes that write only test files and receipts. |
| Supersedes | — (new topic) |
| Inputs | [Catatan arah](../research/SIB-EDITOR-DETAIL-001_CATATAN_ARAH_EDITOR_DAN_METADATA_2026-12-09_v1.0.md), [riset fondasi data](../research/SIB-EDITOR-DETAIL-001_RISET_FONDASI_DATA_2026-12-09_v1.0.md). Where they disagree with this plan, **this plan wins**. |
| Owner decisions | 2026-12-09 (Kais): develop the project by enhancing the Editor as far as possible; agents must be able to edit to the most detailed level through MCP; complete metadata (dinding, plafon, kaca, kusen, struktur…); the 3D model must be a professional detailed model; **doors must not be open by default in 3D** (open was only for the floor plan). Research Q1–Q6 approved ("Setuju semua"). |

**Revision history**
- v1.0 (2026-12-09): first plan.

---

## Objective and User-Visible Definition of Done

**Intent (this version).**
1. **E-1:** every door the Editor builds (owner tool or agent `edit_model`) shows its leaf **closed inside the frame** in the 3D view and in exported geometry. The floor plan (`get_floor_plan`, plan view) keeps the leaf line + 90° swing arc exactly as today.
2. **E-2 evidence:** three measured facts that decide how the detailed-metadata model (arch v3) is stored: (EV1) how large the root `arch` metadata can be before save/reopen or tooling fails, (EV2) whether the other Sibambo consumers survive a document whose root label carries a v3-shaped `arch` value, (EV3) the triangle cost of a professionally detailed door and window, measured against the current bake limits.

**Done when:**
- A new door in the Editor (G8 fixture, and in the browser) has a closed leaf: leaf box between the jambs, flush with the wall face on the swing side, with a 3 mm gap at both jambs and the head.
- Plan output is byte-identical to before for every existing plan test.
- Only the two G8 digests change in the pinned golden files; G1 and G4 stay identical.
- Receipts for EV1–EV3 exist under `D:\projects\sibambo\outputs\editor-detail-evidence\<date>\` and the summary states the numbers.

**Not in this version:** any new element kind, any metadata schema change, `openAngle`, material catalogue, assembly types, MCP tool changes, SketchUp/E4 producer work, Rooms/Benchmark code changes.

---

## Current-State Findings

Inspected 2026-12-09 at Editor `7de8e5cf46e565e8a0a4042ab58979f9d417c723` and Builder `01e243f749f67a89f4f0bea40c7b885b17b1420c` (branch `work/se-05/full-sync-20261113`).

1. **3D door leaf** — `apps/editor/src/lib/arch/elements.ts::openingInserts(kernel, placement, tagFor)`, `else` branch (non-window, non-void = door), today:
   ```ts
   const swing = opening.swing ?? { hinge: 'start', side: 'left' };
   const thickness = Math.min(0.035, 0.75 * fw);
   const length = opening.width - 2 * fw;
   const hingeX = swing.hinge === 'start' ? x0 + fw : x1 - fw;
   const [lx0, lx1] = swing.hinge === 'start' ? [hingeX, hingeX + thickness] : [hingeX - thickness, hingeX];
   const [ly0, ly1] = swing.side === 'left' ? [s.yL, s.yL + length] : [s.yR - length, s.yR];
   parts.push({ kind: 'leaf', solid: box(lx0, lx1, ly0, ly1, zBottom, zTop - fw, 'leaf'), materialId: 'sib-door' });
   ```
   i.e. the leaf stands perpendicular to the wall (open 90°). `box(a0,a1,y0,y1,z0,z1,kind)` = `kernel.boxLocal(s.a, s.d, s.n, …)` in the segment frame: first axis along the wall (`x0…x1` is the opening), second axis across the wall (`s.yR … s.yL` is the wall body, e.g. −0.15…0 on G8's south wall), third axis up.
2. **Frame** (same function): jambs `[x0, x0+fw]`, `[x1−fw, x1]`, head `[zTop−fw, zTop]`, all spanning `s.yR…s.yL`. `fw = frameWidth(w,h,t) = min(0.045, w/12, h/12, t/4)`.
3. **Floor plan** — `plan.ts` (lines ~280–300) draws the door from `opening.swing` independently of the 3D mesh (`door-leaf` line + `door-swing` arc). It does not read the 3D leaf.
4. **Perception** — `perception.ts` reports `swing` from the element data, not geometry. Golden texts `unit/arch/golden/t-p1-describe-scene.txt` and `t-p2-elements.txt` contain no leaf geometry.
5. **Pinned digests** that include the door leaf: only **G8** in `unit/arch/golden/g10-cp5-bake-hashes.json` (`89441c78…2b31`) and `unit/arch/golden/g10-export-hashes.json` (`f4cf6e13…15ec`). G1/G4 have no openings. These digests are also quoted in historical summaries (`docs/implementation-summary/…MCP-MODELING-001_v1.13/v1.23/v1.24`) — historical, not to be edited.
6. **Tests asserting the open leaf:** `unit/arch/elements.test.ts` test "frame dimension rule … door leaf stands perpendicular at the hinge jamb on the swing side" (lines 59–78). `topology-cp5.test.ts` asserts every `door/leaf` face role starts with `leaf/` (unaffected by orientation).
7. **Existing saved documents** store the baked mesh plus `bakedMeshSha256`; `managed.ts` compares the stored mesh with the stored digest, so an old document keeps its open leaf and stays `ok` until its module is re-baked by an edit.
8. **Metadata today** — `metadata.ts`: `ARCH_SCHEMA = 'sibambo-arch-v2'`, exact keys `{schema, modules}`, `MAX_ARCH_MODULES = 64`, `MAX_ARCH_BYTES = 512 KiB`; module canonical JSON ≤ 64 KiB (`schema.ts`). The root instance label holds the metadata JSON (`authoring/model.ts::modelMetadata`). The BOMC web codec (`packages/bomc-document/src/section-codec.ts`, `document.ts`) stores labels in a string table with no per-string cap other than uint32 section limits.
9. **Builder guide** `service/guide/addon/openings.md` (2409 bytes, limit 8192) documents `swing` but says nothing about how the door looks in 3D.

## Root Cause / Gap

The 3D leaf was modelled to mirror the plan symbol (open 90°). For a professional 3D model the leaf must sit closed in the frame; the plan symbol is a separate drawing convention and already lives in `plan.ts`. For the detailed-metadata goal, the storage limits and consumer tolerance of a much larger `arch` value are unmeasured, so the v3 design cannot be frozen yet.

---

## Locked Architecture Decisions

| # | Decision | Rejected alternative |
|---|---|---|
| D1 | The 3D leaf is **always closed** in this version. No new field (`openAngle` is deferred to the opening-component stage E-3). | Adding `openAngle` now; keeping open as default. |
| D2 | Closed leaf geometry (segment frame): `GAP = 0.003`; `thickness = min(0.035, 0.75·fw)` (unchanged formula); **along** `[x0 + fw + GAP, x1 − fw − GAP]`; **across**: `swing.side === 'left'` → `[s.yL − thickness, s.yL]`, `'right'` → `[s.yR, s.yR + thickness]` (flush with the wall face on the side the door opens to); **up** `[zBottom, zTop − fw − GAP]`. `swing.hinge` no longer affects the 3D leaf (it still drives the plan). | Centred leaf; leaf touching the jambs. |
| D3 | `plan.ts`, `perception.ts`, `topology.ts`, `evaluate.ts`, `bake.ts`, schema files: **unchanged**. | Any change to plan symbols. |
| D4 | Old documents are **not** migrated or re-baked on open. A module gets the closed leaf on its next re-bake (any edit of that module). | Auto re-bake on open (would change digests of untouched documents). |
| D5 | Golden update rule: only G8 in the two hash files changes, recorded with a `note` suffix `"; G8 re-pinned 2026-12 by SIB-EDITOR-DETAIL-001 E-1 (closed door leaf)"`. The new values are produced by the existing tests' own computation (Bun), then verified by the existing Node cross-runtime verifier (`bake-managed-cp5.test.ts` "CLI verifier" test). | Regenerating G1/G4; editing historical summaries. |
| D6 | Evidence probes (WP2) add test files under `apps/editor/unit/evidence/` that are **skipped unless** env `SIB_EDITOR_DETAIL_EVIDENCE=1`, and write receipts only to the path in env `SIB_EVIDENCE_OUT` (must be on D: in strict mode). They change no production file. | Probes in production code; receipts in the repo. |

---

## Data and Control Flow

**Before:** `edit_model`/owner tool → `evaluate()` → `openingInserts()` → leaf box perpendicular → `bakeModule()` → mesh + digest in the document → viewer shows an open door. Plan: `plan.ts` from element data → leaf line + arc.

**After:** same pipeline; only the box coordinates in `openingInserts()` change → viewer shows a closed door. Plan pipeline untouched.

---

## Change Surface

**Must change:** `apps/editor/src/lib/arch/elements.ts` (door `else` branch of `openingInserts` only + its JSDoc line "door: frame + leaf" gains "(leaf closed in the frame)"); `apps/editor/unit/arch/elements.test.ts` (the one leaf test); `apps/editor/unit/arch/golden/g10-cp5-bake-hashes.json` and `g10-export-hashes.json` (G8 + note); Builder `service/guide/addon/openings.md` (one sentence).

**New (WP2):** `apps/editor/unit/evidence/ev1-arch-size.test.ts`, `ev2-consumers.test.ts`, `ev3-detail-triangles.test.ts`, receipts under `D:\projects\sibambo\outputs\editor-detail-evidence\<YYYY-MM-DD>\`.

**May change only if a listed test fails solely because of the leaf coordinates:** `unit/arch/topology-cp5.test.ts`, `unit/arch/golden-cp4.test.ts`, Playwright `tests/agent-addon.spec.ts` — only numeric/geometric expectations on the door leaf; record each such edit in the summary.

**Must not change:** everything else in `src/lib/arch/**`, `src/lib/authoring/**`, `packages/**`, viewer/render code, Builder code other than `openings.md`, Rooms/Benchmark/E4 repos.

---

## Implementation Contracts

### C1 · `elements.ts::openingInserts` — door branch

Replace the `else` branch body with (behavioural pseudocode, keep local style):
```ts
} else {
    const swing = opening.swing ?? { hinge: 'start', side: 'left' };
    const thickness = Math.min(0.035, 0.75 * fw);
    const [ly0, ly1] = swing.side === 'left' ? [s.yL - thickness, s.yL] : [s.yR, s.yR + thickness];
    parts.push({ kind: 'leaf', solid: box(x0 + fw + DOOR_GAP, x1 - fw - DOOR_GAP, ly0, ly1, zBottom, zTop - fw - DOOR_GAP, 'leaf'), materialId: 'sib-door' });
}
```
with module constant `export const DOOR_GAP = 0.003;` placed next to `frameWidth`, JSDoc "Clearance between a closed door leaf and its frame (jambs and head), metres." Nothing else in the function changes (try/catch/finally, release order, part order, material id).

Inputs: `placement` (unchanged). Outputs: same `InsertPart[]` shape and order (`frame`, `leaf`). No state.

Guard: `x1 − fw − GAP > x0 + fw + GAP` always holds because `fw ≤ w/12` and the schema requires `width > 0`; for `width < 12·GAP·…` edge, see Edge Cases.

### C2 · `elements.test.ts`

Rename the test to `'frame dimension rule fw = min(0.045, w/12, h/12, t/4); door leaf is closed in the frame, flush with the swing-side wall face'` and replace the leaf expectations:
- G8 door (south wall, `yL = 0`, `yR = −0.15`, side left, x0 = 1.0, w = 0.9, h = 2.1, fw = 0.0375, lt = 0.028125, GAP = 0.003):
  `leaf.min[0] ≈ 1.0 + fw + GAP`, `leaf.max[0] ≈ 1.9 − fw − GAP`, `leaf.min[1] ≈ −lt`, `leaf.max[1] ≈ 0`, `leaf.min[2] ≈ 0`, `leaf.max[2] ≈ 2.1 − fw − GAP` (all `toBeCloseTo(…, 6)`).
- `d2` (along 2.0, hinge end, side right): `leaf2.min[0] ≈ 2.0 + fw + GAP`, `leaf2.max[0] ≈ 2.9 − fw − GAP`, `leaf2.min[1] ≈ −0.15`, `leaf2.max[1] ≈ −0.15 + lt`.
- **New negative assertion:** for both doors the leaf bbox lies inside the wall slab across the wall: `leaf.min[1] ≥ yR − 1e-9 && leaf.max[1] ≤ yL + 1e-9` (−0.15…0) — this fails on the old open leaf.
- **New assertion (gap to the jambs and head):** `leaf.min[0] − (1.0 + fw) ≈ GAP`, `(1.9 − fw) − leaf.max[0] ≈ GAP`, `(2.1 − fw) − leaf.max[2] ≈ GAP` (the frame part is one unioned solid, so the jamb faces are taken from the known `x0 + fw` / `x1 − fw` / `zTop − fw` values).
Glazing assertions unchanged.

### C3 · Golden digests

Run `bun test unit/arch` once with the new code; the two G10 tests fail and print the actual G8 digests. Copy **only** the G8 values into both JSON files and append the D5 note suffix. Re-run: all of `unit/arch` must pass, including the Bun-vs-Node CLI verifier test.

### C4 · Builder `openings.md`

Append to the `door` bullet: ` In 3D the leaf is always shown closed in its frame; the floor plan shows the leaf and swing arc from swing.` (≤ 140 bytes added). No example block change.

### C5 · Evidence probes (WP2)

Each test file starts with `const RUN = process.env.SIB_EDITOR_DETAIL_EVIDENCE === '1'; const OUT = process.env.SIB_EVIDENCE_OUT;` and uses `test.skipIf(!RUN)`. When `RUN` and `OUT` is empty → throw "SIB_EVIDENCE_OUT required".

- **EV1 — arch size ceiling** (`ev1-arch-size.test.ts`): build documents through the existing harness (`unit/arch/fixtures/agent-harness.ts::newDocument` and the existing bake path) with 1, 8, 32, 64 modules where each module is G8 plus N extra `opening` elements on longer walls until canonical module JSON reaches 16, 32, 60 KiB. For each: measure `JSON.stringify(arch)` bytes, `validateAuthoringDocument` time, BOMC write time and size, reopen time, and whether reopen yields an equal `arch`. Additionally run a **label-only codec probe**: take the saved G8 graph, replace the root instance label with a JSON string of 0.5, 1, 2 and 4 MiB (the G8 metadata object plus one extra top-level key `"pad"` holding a string of `a` characters), and write/reopen it with the `packages/bomc-document` writer/reader **directly** (not through `modelMetadata`, which would correctly reject the extra key). Measure write ms, reopen ms, file bytes, and whether the reopened label is byte-equal. Receipt `ev1.json` = table of rows `{modules, archBytes, labelBytes, validateMs, writeMs, reopenMs, fileBytes, equal}`.
- **EV2 — consumer tolerance** (`ev2-consumers.test.ts`): write two BOMC files to `OUT`: `ev2-v2.bomc` (G8 document as saved today) and `ev2-v3shape.bomc` (same graph, root label JSON = v2 value plus a top-level `"library": {"materials": [], "assemblies": []}` and `"schema": "sibambo-arch-v3"`, written via the raw writer). The test itself only checks the web reader opens both (`reader.ts` open → no throw) and records whether `modelMetadata` rejects the v3 shape (expected: rejects, fail-closed). The **cross-repo readback** (Rooms, Benchmark, model-viewer/E4 viewer) is a **manual-runner step** in WP2 step 4: open both files in each consumer's local dev server or CLI reader if one exists; record `opens / shows geometry / error text`. If a consumer has no local reader, record `no-reader`. No code changes in those repos.
- **EV3 — detail triangle cost** (`ev3-detail-triangles.test.ts`): with the real kernel, build in a throw-away module (not production code) three probe assemblies using only `kernel.boxLocal` and `kernel.union/subtract` (as `openingInserts` does): (a) today's door (frame + closed leaf), (b) "professional door": frame with 3 profile steps (rebate) per jamb/head, leaf with 2 panel recesses, 2 hinge boxes, 1 handle box, (c) "professional window": frame with rebate, 2 sashes each with frame + glass, sill with drip. Record per assembly: positions, faces, triangles. Compute how many of each fit the per-module bake limits (8192 positions, 4096 faces, 20000 triangles) next to a 4-wall room. Receipt `ev3.json`.
- Receipts also store `git rev-parse HEAD` of the Editor and `Bun.version`.

---

## Invariants

1. `get_floor_plan` / plan SVG output for every existing fixture is byte-identical (existing `plan-cp9.test.ts` passes unchanged).
2. `describe_scene` / `describe_element` goldens unchanged.
3. Part list and order per opening unchanged (`door/frame`, `door/leaf`); materials unchanged (`sib-frame`, `sib-door`).
4. G1 and G4 digests unchanged; G8 digests identical under Bun and Node.
5. A saved document from before this change opens with managed state `ok` and its stored mesh unchanged.
6. No production file changes in WP2.

## Edge Cases and Failure Semantics

| Case | Behaviour |
|---|---|
| Narrow door (e.g. w = 0.3): along span = w − 2fw − 2·GAP = 0.3 − 0.05 − 0.006 > 0 | Leaf built normally. Minimum schema width > 0 → for `w < 2·fw + 2·GAP + 0.001` (≈ w < 0.0076 m) the leaf box would be inverted: **skip the leaf part** (frame only) when `x1 − fw − GAP − (x0 + fw + GAP) < 0.001` or `zTop − fw − GAP − zBottom < 0.001`. Add this guard and a unit test (`width 0.006`). |
| Thin wall (t = 0.05): lt = min(0.035, 0.75·0.0125) = 0.009 | Leaf within wall body; covered by the invariant assertion. |
| Door on a curved/closed loop wall segment | Same segment frame as today; no new case. |
| Old document edited later | Its module re-bakes; door closes; digest updates normally. |

## Work Packages

### WP1 — E-1 closed door leaf · risk low · any implementer · Sol review not required
1. Branch `work/editor-detail-001/e1` from `work/se-05/full-sync-20261113` in **sibambo-editor** and in **sibambo-bomc-builder**.
2. C1 (incl. the narrow-door guard), C2 (+ narrow-door test `'a door too narrow for a leaf keeps its frame and has no leaf part'` expecting part ids `['d/frame', 'walls']` for a 0.006 m door in a G3 room).
3. C3.
4. C4 (Builder) and run Builder `tests/test_addon_guide.py` + Editor `unit/guide/guide-examples.test.ts`.
5. Full Editor `bun test` (unit) and `bun run check`; Playwright `tests/agent-addon.spec.ts` if it runs locally (it is an existing suite; if it needs the Builder service, run it as the README describes).
- **Acceptance:** all listed suites green; diff matches §Expected Final Diff.

### WP2 — E-2 evidence EV1–EV3 · risk medium · any implementer
1. C5 test files on the same Editor branch.
2. Run with `SIB_EDITOR_DETAIL_EVIDENCE=1 SIB_EVIDENCE_OUT=D:\projects\sibambo\outputs\editor-detail-evidence\<date>` (set `TEMP`/`TMP` to `D:\projects\sibambo\scratch\editor-detail-ev\`).
3. Confirm the default `bun test` still skips them.
4. EV2 cross-repo readback: for `sibambo-rooms`, `sibambo-benchmark`, `model-viewer`, locate an existing local BOMC open path (dev server file picker or CLI); open both EV2 files; record results in `ev2-consumers.md`. **Do not edit those repos.** Browser use is allowed (workspace policy); native app control is not needed.
- **Acceptance:** `ev1.json`, `ev2-*.bomc`, `ev2-consumers.md`, `ev3.json` exist; summary quotes the key numbers.

### WP3 — E-2 arch v3 library (materials + assembly types) · **blocked → PLAN v1.1**
Not executable in v1.0. v1.1 will be written from WP2 receipts and must keep these already-approved decisions (from research Q1–Q6):
- Three layers: **material catalogue → assembly types → elements** (`typeId`), library stored **once per document** (not per module).
- IFC-aligned patterns: LayerSet (walls, slabs, ceilings), ProfileSet (columns, beams, kusen), ConstituentSet (windows, doors: frame, glazing, leaf, hardware).
- Target LOD 300, then 350.
- Every catalogue number carries `source` and `confidence`; no invented SNI/civil numbers; specs are proposals, not structural calculations.
- v2 documents stay readable; migration happens on save.
- MCP additions planned: `set_library_material`, `set_assembly_type`, `remove_assembly_type`, `apply_type` (with `dryRun`), opening component attributes, `check_model` rules, materials summary.
Open questions v1.1 must settle with WP2 data: where the library lives (root label vs. a dedicated BOMC section — section set is closed today), size caps, consumer compatibility strategy, triangle budget per element class.

### Roadmap (not planned here)
E-3 layered walls + opening components (+ `openAngle`), E-4 ceilings/finishes, E-5 structure (columns, beams, footings), E-6 roof and stairs. Each gets its own PLAN version.

## Test and Verification Contract

| ID | File | Behaviour | Expected | Negative |
|---|---|---|---|---|
| T1 | `unit/arch/elements.test.ts` | closed leaf geometry (C2) | bboxes as listed | leaf never outside −0.15…0 across the wall |
| T2 | same | narrow door guard | no leaf part | no kernel error |
| T3 | `unit/arch/bake-managed-cp5.test.ts` (existing) | G8 bake digest | equals new pin, Bun = Node | G1/G4 unchanged |
| T4 | `unit/arch/golden-cp4.test.ts` (existing) | G8 export digest | equals new pin | — |
| T5 | `unit/arch/plan-cp9.test.ts` (existing, unchanged) | plan output | passes unchanged | — |
| T6 | `unit/arch/perception-cp8.test.ts` (existing, unchanged) | perception goldens | passes unchanged | — |
| T7 | Builder `tests/test_addon_guide.py`, Editor `unit/guide/guide-examples.test.ts` | guide sizes/topics | pass | — |
| T8 | WP2 tests with env | receipts | files written | default run skips |

Visual outcome (door looks closed and professional) is a manual gate (M1).

## Expected Final Diff

Editor: `elements.ts` (≈ 10 lines), `elements.test.ts` (one test rewritten + one new test), two golden JSON files (G8 + note), three new evidence tests. Builder: `openings.md` (one sentence). Scope drift: any change in `plan.ts`, `perception.ts`, schemas, `metadata.ts`, viewer code, or G1/G4 digests.

## Checkpoints

- **CP1 (after WP1 step 2):** T1, T2 pass; G10 tests fail **only** on G8. Any other failing test → S2.
- **CP2 (after WP1):** full Editor unit suite + guide tests green; diff = expected. Commit, push branch, open PR to `work/se-05/full-sync-20261113` (never merge).
- **CP3 (after WP2):** receipts present; summary filled. Hand to PLAN v1.1 (owner asks for it).

## Stop Conditions

- **S1** `openingInserts` no longer matches Finding 1 (code moved/changed) → stop.
- **S2** after C1 any test other than T1/T3/T4 (and the conditional files listed) fails → stop, report; do not adjust unrelated expectations.
- **S3** Bun and Node disagree on the new G8 digest → stop (determinism regression).
- **S4** an EV2 consumer needs code changes to even open a file → record, do not change it.
- **S5** upstream branch moved in files this plan edits → stop and report.

## Manual Gates

| ID | Owner | Steps | Expected |
|---|---|---|---|
| M1 | Kais | Start the local demo, create a room with a door (owner tool or agent), orbit around it in 3D; open the plan view | 3D: door closed, flush on the swing side, small gaps visible up close; plan: leaf + arc as before |
| M2 | Kais | Open an older saved document with doors | Doors still open until you edit that module; after an edit they close |

## Executor Completion Report Requirements

`docs/implementation-summary/IMPLEMENTATION_SUMMARY_YYYY-MM-DD_SIB-EDITOR-DETAIL-001_v1.0.md`: files changed, commits and PR links (Editor and Builder branches), old → new G8 digests, tests run and results, conditional-file edits (if any) with reason, EV1–EV3 numbers and receipt paths, deviations, unverified claims, diff-scope comparison, **User Test Card** (M1, M2, how to report: screenshot + session id).

## Final adversarial pass (planner)

- *Leaf closed but intersecting the frame or sticking out of the wall* → D2 gaps, T1 containment assertion.
- *Executor "fixes" the plan symbol to match* → D3, Invariant 1, T5 unchanged.
- *Re-pinning every digest to make tests green* → D5, Invariant 4, S2/S3.
- *Silent migration of old documents* → D4, M2.
- *Evidence probes leaking into production or default CI* → D6, T8 negative.
- *Designing arch v3 without data* → WP3 blocked → PLAN v1.1.
- Remaining judgement: whether the closed door "looks professional" (M1). EV2 cross-repo readback needs finding each consumer's open path; that step is bounded to recording results, so it stays safe.
