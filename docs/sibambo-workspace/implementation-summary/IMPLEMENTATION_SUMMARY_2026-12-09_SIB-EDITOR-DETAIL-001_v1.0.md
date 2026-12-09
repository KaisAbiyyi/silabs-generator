# IMPLEMENTATION SUMMARY — SIB-EDITOR-DETAIL-001 v1.0 · Editor detail: closed 3D door leaf (WP1 / E-1) + arch v3 metadata foundation evidence (WP2 / E-2)

| Field | Value |
|---|---|
| Plan ID | **SIB-EDITOR-DETAIL-001** |
| Summary Version | **1.0** |
| Date | 2026-12-09 14:49, Asia/Jakarta |
| Governing Plan | [MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EDITOR-DETAIL-001_v1.0.md](../implementation-plan/MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EDITOR-DETAIL-001_v1.0.md) (v1.0) |
| Governing Review | None (WP1 Sol review not required; WP2 feeds PLAN v1.1) |
| Executor | Gemini 4 Neon (High), no subagents used |
| Supersedes | — (first summary) |
| Overall Status | **WP1 done (automated; M1/M2 manual gates pending), WP2 done, WP3 blocked → PLAN v1.1 (not started)** |

---

## Work Package Status

| WP | Scope | Status | Notes |
|---|---|---|---|
| **WP1** | E-1 closed door leaf in 3D (`elements.ts`, `elements.test.ts`, G8 golden re-pins, Builder `openings.md`) | **done** (automated gates passed; manual gates M1/M2 pending owner) | Committed, pushed, PRs opened to `work/se-05/full-sync-20261113` (not merged). |
| **WP2** | E-2 evidence probes EV1–EV3 + cross-repo EV2 consumer readback | **done** | All 3 gated probe tests committed on Editor branch; receipts written under `D:\projects\sibambo\outputs\editor-detail-evidence\2026-12-09\`. |
| **WP3** | E-2 arch v3 library (materials + assembly types) | **blocked → PLAN v1.1** (`not started`) | Deliberately untouched per plan and user directive; ready for PLAN v1.1 authoring from WP2 receipts. |

---

## Repositories, Worktrees, Commits, and PRs

Dedicated git worktrees used (main workspace clones left untouched):
- Editor worktree: `D:\projects\sibambo\scratch\worktrees\editor-detail-001-e1\editor`
- Builder worktree: `D:\projects\sibambo\scratch\worktrees\editor-detail-001-e1\builder`

| Repository | Base Branch / Baseline SHA | Feature Branch | Commits | Pull Request (unmerged) |
|---|---|---|---|---|
| `sibambo-editor` | `work/se-05/full-sync-20261113` (`7de8e5cf46e565e8a0a4042ab58979f9d417c723`) | `work/editor-detail-001/e1` | WP1: `8a4342089a4d25a9b4a548e013778265b7a88216`<br>WP2: `198355f0f273951495fd87c7a03c42ec3c3a6717` | https://github.com/KaisAbiyyi/sibambo-editor/pull/42 |
| `sibambo-bomc-builder` | `work/se-05/full-sync-20261113` (`01e243f749f67a89f4f0bea40c7b885b17b1420c`) | `work/editor-detail-001/e1` | WP1: `04f0c4ec8d9ff3c5ffa1fc9eb5c22a80e4ed4e40` | https://github.com/KaisAbiyyi/sibambo-bomc-builder/pull/102 |

### Exact Files Changed

**`sibambo-editor`**
- Modified (WP1):
  - `apps/editor/src/lib/arch/elements.ts` (+12/-7)
  - `apps/editor/unit/arch/elements.test.ts` (+27/-11)
  - `apps/editor/unit/arch/golden/g10-cp5-bake-hashes.json` (+2/-2)
  - `apps/editor/unit/arch/golden/g10-export-hashes.json` (+2/-2)
- Added (WP2):
  - `apps/editor/unit/evidence/ev1-arch-size.test.ts`
  - `apps/editor/unit/evidence/ev2-consumers.test.ts`
  - `apps/editor/unit/evidence/ev3-detail-triangles.test.ts`

**`sibambo-bomc-builder`**
- Modified (WP1):
  - `service/guide/addon/openings.md` (+1/-1; +108 bytes appended to `door` bullet, total file well under 8192-byte cap)

**Conditional-file edits:** None (`topology-cp5.test.ts`, `golden-cp4.test.ts`, `tests/agent-addon.spec.ts` required zero edits).

**Consumer repositories (`sibambo-rooms`, `sibambo-benchmark`, `model-viewer`):** Zero edits.

---

## Golden Digest Transitions (G8 Only)

Per D5 and Invariant 4, **only G8** changed; **G1 and G4 remain byte-identical**. Both files carry the exact D5 note suffix `"; G8 re-pinned 2026-12 by SIB-EDITOR-DETAIL-001 E-1 (closed door leaf)"`.

| File | Fixture | Old SHA-256 | New SHA-256 | Bun = Node |
|---|---|---|---|---|
| `apps/editor/unit/arch/golden/g10-cp5-bake-hashes.json` | G1 | `63aac6fd8651c3f9cce3ac22441b91b2ebe0111a29dcb1975dbe85d3813a170b` | unchanged | Verified (`G10-CP5 CLI verifier`) |
| `apps/editor/unit/arch/golden/g10-cp5-bake-hashes.json` | G4 | `0ec88fe09436ea1c8300ab58d6f8a55bfea680590cdea0b464ecdbe118bbecc0` | unchanged | Verified (`G10-CP5 CLI verifier`) |
| `apps/editor/unit/arch/golden/g10-cp5-bake-hashes.json` | **G8** | `89441c782db90984e7c65d5b59ddde438792b754fb3b041c6780d273237d2b31` | **`7a706486fd9ba9699beba9f04590acdad12c5373234c31e0624f28e039263907`** | **Verified** (`G10-CP5 CLI verifier`: Bun 1.4.4 = Node v24.22.3) |
| `apps/editor/unit/arch/golden/g10-export-hashes.json` | G1 | `efff22ffc92b11d2b0df3a940104136466bcd4c29bbb8ff35a244b17ff9a04e0` | unchanged | Verified (fresh kernels) |
| `apps/editor/unit/arch/golden/g10-export-hashes.json` | G4 | `7e4508b59ad46cdf18ff0da2d4bad5db641ee2bf7bc7875587578addf6844e8b` | unchanged | Verified (fresh kernels) |
| `apps/editor/unit/arch/golden/g10-export-hashes.json` | **G8** | `f4cf6e13f35f246f5daa95ba62fce86d4556760d24b6bb62399e74bb9e5615ec` | **`56e462f39ef319eac9a36f99120df36caf560899c874748243965f8ab2be31f6`** | Verified (fresh kernels) |

---

## Automated Tests Run and Results

All temp/scratch files used `TEMP=TMP=D:\projects\sibambo\scratch\editor-detail-ev`. No LLM clients were run against MCP.

| Check | Command / Environment | Result | Notes / Limits |
|---|---|---|---|
| **CP1 pre-repin arch check** | `bun test unit/arch` (before re-pinning G8) | 369 pass, 3 fail | **Only** the two G8 pin assertions and G10-CP5 CLI verifier failed; T1/T2 passed; G1/G4/plan/perception/topology passed unchanged. |
| **Builder guide tests (T7)** | `python -m unittest tests/test_addon_guide.py -v` (Builder `.venv` Python 3.13.12, `PYTHONPATH` = worktree) | **10 pass, 0 fail** (0.108s) | Verifies all 11 topics, byte budgets, and guide contract. |
| **Editor typecheck** | `bun run check` (`svelte-kit sync && svelte-check --tsconfig ./tsconfig.json`) | **0 errors, 0 warnings** | Includes new `unit/evidence/*.test.ts`. |
| **Editor full unit suite (T1–T8 negative)** | `bun test unit --timeout 30000` with `SIBAMBO_BUILDER_ROOT=<builder worktree>` and evidence env unset | **739 pass, 3 skip, 0 fail** (67 files, 20,961 expects, 109.7s) | Covers T1, T2 (`elements.test.ts`), T3 (`bake-managed-cp5.test.ts` incl. Bun-vs-Node CLI verifier), T4 (`golden-cp4.test.ts`), T5 (`plan-cp9.test.ts`, unchanged), T6 (`perception-cp8.test.ts`, unchanged), T7 (`guide-examples.test.ts`), and confirms all 3 WP2 evidence tests skip by default. |
| **WP2 evidence probes (T8 positive)** | `SIB_EDITOR_DETAIL_EVIDENCE=1 SIB_EVIDENCE_OUT=D:\projects\sibambo\outputs\editor-detail-evidence\2026-12-09 bun test unit/evidence --timeout 300000` | **3 pass, 0 fail** | Wrote `ev1.json`, `ev2-v2.bomc`, `ev2-v3shape.bomc`, `ev2-web-reader.json`, `ev3.json`. |
| **EV2 cross-repo consumer readback** | Headless Chromium (`chromium-1255`) against `sibambo-rooms` (`build/index.js`) & `sibambo-benchmark` (`build/index.js`), plus `@sibambo/e4-import` `BomcLoader` CLI check and `model-viewer` source audit | **Completed, 0 consumer errors** | Wrote `ev2-consumers.md`, `ev2-browser-results.json`, and 4 PNG screenshots. Zero edits to consumer repos. |
| **Playwright `tests/agent-addon.spec.ts`** | *Not run* | **Not run** | `agent-addon.spec.ts` hardcodes sibling `path.join(workspace, 'sibambo-bomc-builder')` and requires building the full local demo bundle; our isolated worktree uses sibling name `builder`. No assertions in `agent-addon.spec.ts` depend on 3D door leaf bbox (it checks `edges > 24`, Denah SVG swing arc, and reads `g10-cp5-bake-hashes.json` dynamically). Recorded under Unverified Claims. |

---

## WP2 Evidence Results (EV1–EV3)

Receipt directory: `D:\projects\sibambo\outputs\editor-detail-evidence\2026-12-09\`
- [`ev1.json`](file:///D:/projects/sibambo/outputs/editor-detail-evidence/2026-12-09/ev1.json)
- [`ev2-v2.bomc`](file:///D:/projects/sibambo/outputs/editor-detail-evidence/2026-12-09/ev2-v2.bomc), [`ev2-v3shape.bomc`](file:///D:/projects/sibambo/outputs/editor-detail-evidence/2026-12-09/ev2-v3shape.bomc)
- [`ev2-web-reader.json`](file:///D:/projects/sibambo/outputs/editor-detail-evidence/2026-12-09/ev2-web-reader.json), [`ev2-browser-results.json`](file:///D:/projects/sibambo/outputs/editor-detail-evidence/2026-12-09/ev2-browser-results.json), [`ev2-consumers.md`](file:///D:/projects/sibambo/outputs/editor-detail-evidence/2026-12-09/ev2-consumers.md)
- [`ev3.json`](file:///D:/projects/sibambo/outputs/editor-detail-evidence/2026-12-09/ev3.json)
- Runtime: Bun `1.4.4` (receipt `gitHead`: `7de8e5cf46e565e8a0a4042ab58979f9d417c723` with WP1/WP2 working tree prior to commits `8a43420`/`198355f`).

### EV1 — Arch Size Ceiling & Label-Only Codec Probe (`ev1.json`)

**Part A — Managed-arch matrix (through `newDocument` + `bakeModule` + `validateAuthoringDocument` + `BomcWriter` + `readWebBomc`):**

| Modules | Target / Mod | Canonical Mod Bytes | Elements / Openings / Materials | Status | `archBytes` | `labelBytes` | `validateMs` | `writeMs` | `reopenMs` | `fileBytes` | `equal` |
|---:|---:|---:|---|---|---:|---:|---:|---:|---:|---:|---|
| 1 | 16 KiB | 16,619 | 47 / 44 / 1 | `ok` | 16,824 | 16,896 | 8.834 | 29.285 | 20.480 | 9,405 | `true` |
| 8 | 16 KiB | 16,619 | 47 / 44 / 1 | `ok` | 134,330 | 134,402 | 42.733 | 92.390 | 56.757 | 35,480 | `true` |
| 32 | 16 KiB | 16,619 | 47 / 44 / 1 | `rejected` at mod 32 | 520,453 (at 31) | 520,525 | — | — | — | — | `false` (`ARCH_BYTES_LIMIT`) |
| 64 | 16 KiB | 16,619 | 47 / 44 / 1 | `rejected` at mod 32 | 520,453 (at 31) | 520,525 | — | — | — | — | `false` (`ARCH_BYTES_LIMIT`) |
| 1 | 32 KiB | 33,094 | 91 / 88 / 1 | `ok` | 33,299 | 33,371 | 25.098 | 55.538 | 70.065 | 15,036 | `true` |
| 8 | 32 KiB | 33,094 | 91 / 88 / 1 | `ok` | 266,130 | 266,202 | 159.015 | 278.655 | 302.657 | 62,333 | `true` |
| 32 | 32 KiB | 33,094 | 91 / 88 / 1 | `rejected` at mod 16 | 498,970 (at 15) | 499,042 | — | — | — | — | `false` (`ARCH_BYTES_LIMIT`) |
| 64 | 32 KiB | 33,094 | 91 / 88 / 1 | `rejected` at mod 16 | 498,970 (at 15) | 499,042 | — | — | — | — | `false` (`ARCH_BYTES_LIMIT`) |
| 1 | 60 KiB | 61,488 | 128 / 125 / 123 | `ok` | 61,693 | 61,765 | 58.795 | 113.454 | 57.487 | 20,358 | `true` |
| 8 | 60 KiB | 61,488 | 128 / 125 / 123 | `ok` | 493,282 | 493,354 | 391.096 | 520.747 | 406.636 | 88,283 | `true` |
| 32 | 60 KiB | 61,488 | 128 / 125 / 123 | `rejected` at mod 9 | 493,282 (at 8) | 493,354 | — | — | — | — | `false` (`ARCH_BYTES_LIMIT`) |
| 64 | 60 KiB | 61,488 | 128 / 125 / 123 | `rejected` at mod 9 | 493,282 (at 8) | 493,354 | — | — | — | — | `false` (`ARCH_BYTES_LIMIT`) |

**Part B — Label-only codec probe (raw `BomcWriter` / `readWebBomc` bypassing `modelMetadata`):**

| Target Label Size | `archBytes` | `labelBytes` | `writeMs` | `reopenMs` | `fileBytes` (deflate) | Byte-Equal |
|---:|---:|---:|---:|---:|---:|---|
| 0.5 MiB | 825 | 524,288 | 42.580 | 21.484 | 4,020 | `true` |
| 1.0 MiB | 825 | 1,048,576 | 42.758 | 17.114 | 4,532 | `true` |
| 2.0 MiB | 825 | 2,097,152 | 79.632 | 23.735 | 5,556 | `true` |
| 4.0 MiB | 825 | 4,194,304 | 156.370 | 50.356 | 7,604 | `true` |

**EV1 takeaway for PLAN v1.1:** The BOMC binary string-table codec round-trips up to 4 MiB root labels cleanly (~156 ms write, ~50 ms reopen, byte-equal). Current limits are policy constants (`MAX_ARCH_BYTES = 512 KiB`, `elements.maxItems = 128` in `arch-module-v2.schema.json`) and `validateAuthoringDocument` cost (~391 ms at 8 × 60 KiB / 1,024 elements).

### EV2 — Consumer Tolerance (`ev2-web-reader.json`, `ev2-consumers.md`)

| Consumer | Commit / Build | `ev2-v2.bomc` (3,332 B) | `ev2-v3shape.bomc` (3,356 B) | Error Text |
|---|---|---|---|---|
| **Editor web reader** (`readWebBomc` + `modelMetadata`) | `work/editor-detail-001/e1` | opens; `modelMetadata` accepts (`sibambo-arch-v2`); `editable: true` | opens in `readWebBomc`; `modelMetadata` **rejects** fail-closed; `editable: false` (viewer-only) | `Unsupported arch metadata: expected {schema:"sibambo-arch-v2", modules:[...]}.` |
| **sibambo-rooms** | `e15f5c39d0a317a12b07c118a380bd7501b0913d` (built `build/index.js`, build `1ff27ef3`) | **opens & shows geometry** (900×710 canvas, 1 Room Candidate `11.4 m²`, 75% conf.) | **opens & shows geometry** (identical 900×710 render + closed door leaf, 1 Room Candidate `11.4 m²`, 75% conf.) | none |
| **sibambo-benchmark** | `e75df88e4bed8f32ae1ae99c90df8cdf1646ba38` (built `build/index.js` + `BomcLoader`) | **opens & shows geometry** (928×377 canvas; `49 faces · 2 instances · 1 meshes · 152 tris`) | **opens & shows geometry** (identical 928×377 render; `49 faces · 2 instances · 1 meshes · 152 tris`) | none |
| **model-viewer** | `3d69e0ae26cadb10eda554bb8232b23b23040066` | **no-reader** (JSON-only viewer; no `.bomc` loader) | **no-reader** | N/A |

### EV3 — Detail Triangle Cost (`ev3.json`)

Baseline 4-wall room (G3 baked): `16` positions, `10` faces, `32` triangles (raw: `29` verts, `58` tris).
Remaining per-module bake budget after 4-wall room (`8192 / 4096 / 20000`): `8,176` positions, `4,086` faces, `19,968` triangles.

| Assembly | Baked Positions | Baked Faces | Baked Triangles | Raw Kernel Verts / Tris | Max Fit Next to 4-Wall Room | Limiting Factor |
|---|---:|---:|---:|---|---:|---|
| `(a) today-door` (closed leaf, E-1) | 24 | 16 | 40 | 29 / 50 | **255** (pos: 340, face: 255, tri: 499) | `faces` |
| `(b) professional-door` (3-step rebate frame, 2-panel recessed leaf, 2 hinges, 1 handle) | 100 | 64 | 180 | 118 / 216 | **63** (pos: 81, face: 63, tri: 110) | `faces` |
| `(c) professional-window` (rebated frame + mullion, 2 sashes frame+glass, sill w/ drip) | 104 | 63 | 200 | 146 / 284 | **64** (pos: 78, face: 64, tri: 99) | `faces` |

---

## Deviations and Diff-Scope Comparison

### Comparison with §Expected Final Diff

| Plan Expected Final Diff | Actual Diff | Match |
|---|---|---|
| Editor: `elements.ts` (≈ 10 lines) | `apps/editor/src/lib/arch/elements.ts` (+12/-7 lines: `DOOR_GAP`, JSDoc update, closed leaf + narrow-door guard) | Exact |
| Editor: `elements.test.ts` (1 test rewritten + 1 new test) | `apps/editor/unit/arch/elements.test.ts` (+27/-11 lines: rewritten leaf test + narrow-door test) | Exact |
| Editor: two golden JSON files (G8 + note) | `g10-cp5-bake-hashes.json` (+2/-2) & `g10-export-hashes.json` (+2/-2); only G8 + D5 note suffix | Exact |
| Editor: three new evidence tests | `unit/evidence/ev1-arch-size.test.ts`, `ev2-consumers.test.ts`, `ev3-detail-triangles.test.ts` | Exact |
| Builder: `openings.md` (one sentence) | `service/guide/addon/openings.md` (+1/-1 line; 108 bytes appended to `door` bullet) | Exact |
| Forbidden scope (`plan.ts`, `perception.ts`, schemas, `metadata.ts`, viewer code, G1/G4 digests, consumer repos) | Zero changes | Exact |

### Minor Deviations / Operational Notes

1. **EV1 60 KiB module construction:** `arch-module-v2.schema.json` caps `elements` at `maxItems: 128`. Adding 123 extra `void` openings (with 64-char IDs) reached ~45 KiB; to reach 60 KiB cleanly inside the valid v2 schema, `ev1-arch-size.test.ts` added 123 shared declared `materials` (same RGBA across modules, so zero collision). This is itself useful schema evidence for PLAN v1.1.
2. **EV2 `sibambo-rooms` read-only runner hook:** `sibambo-rooms` had a built `apps/rooms/build/index.js` but no workspace root `node_modules/three`, so starting it required a read-only Node `--import` resolver hook in `D:\projects\sibambo\scratch\editor-detail-ev\resolve-three.mjs` pointing `three` at `sibambo-benchmark`'s `three@0.184.0`. Zero files were modified in `sibambo-rooms`.
3. **Receipt `gitHead`:** `ev1.json`, `ev2-web-reader.json`, and `ev3.json` were generated immediately before committing, so their `gitHead` records the baseline commit `7de8e5cf46e565e8a0a4042ab58979f9d417c723` (with the exact committed WP1/WP2 tree).
4. **Playwright `tests/agent-addon.spec.ts`:** Skipped in this isolated worktree because `tests/agent-addon.spec.ts` hardcodes sibling `sibambo-bomc-builder` and requires a built production demo server.

### Unverified Claims

- **M1 (visual fidelity & professional appearance of closed door in 3D + unchanged plan view):** Pending owner manual verification.
- **M2 (older saved document keeps open doors until edited, then closes on re-bake):** Pending owner manual verification (unit invariant covered in `managed.ts` / D4 design, not manually exercised in browser).
- **Chromium G10 digest parity via `tests/agent-addon.spec.ts`:** Not run in this worktree (Bun and Node G10-CP5 parity verified via `bake-managed-cp5.test.ts`).

---

## Long-Term Progress Report

- **Parent objective:** Enhance Sibambo Editor toward professional LOD 300/350 3D models with full metadata and fine-grained MCP agent editing (`SIB-EDITOR-DETAIL-001`).
- **Current phase:** Stage E-1 (closed 3D door leaf) implemented + Stage E-2 evidence (EV1–EV3) collected.
- **Completed milestones:** WP1 automated implementation & PRs (#42 Editor, #102 Builder); WP2 EV1–EV3 receipts & cross-repo consumer tolerance proof.
- **Remaining work:** Owner manual verification of M1/M2 → PR merge decision → author **PLAN v1.1** for WP3 (`arch` v3 library: material catalogue, assembly types, element `typeId`, MCP tools) using EV1–EV3 data → future stages E-3…E-6.
- **Next user-visible deliverable:** Owner approves M1/M2 on `work/editor-detail-001/e1`, merges PR #42 & PR #102, and requests PLAN v1.1 for WP3 (`arch` v3 library). Definition of done for v1.1: frozen execution contract resolving library storage location, size caps, consumer compatibility, and per-element triangle budget from EV1–EV3 receipts.

---

## User Test Card (Owner-Run Manual Gates M1 & M2)

### What changed
- In 3D view and exported BOMC geometry, every newly built or re-baked door leaf now sits **closed inside its frame**, flush with the wall face on the swing side (`swing.side`), with a **3 mm clearance gap** at both jambs and the head (instead of standing open 90°).
- The **2D floor plan (Denah)** is unchanged: it still renders the door leaf line + 90° swing arc from `swing`.
- Older saved `.bomc` documents are not auto-migrated on open; their doors stay as saved until you edit that module (triggering a re-bake).
- Builder's `openings.md` guide now documents that the 3D leaf is closed while the floor plan shows the swing arc.

### How to start
Run from the worktrees on branch `work/editor-detail-001/e1`:
- Editor worktree: `D:\projects\sibambo\scratch\worktrees\editor-detail-001-e1\editor`
- Builder worktree: `D:\projects\sibambo\scratch\worktrees\editor-detail-001-e1\builder`
- Start Editor dev server (`bun run dev` in `apps/editor`) or your local demo launcher pointing at those worktrees (or checkout `work/editor-detail-001/e1` after reviewing PR #42 / #102).

### What to look at
1. **M1 — New room with door (3D + Plan):**
   - Create a room with a door (via owner tool or your own MCP client/prompts).
   - Orbit around the door in 3D from both sides of the wall and zoom in on the jambs and head.
   - Open the 2D floor plan (**Denah**).
   - **Expected:** In 3D, the door leaf is closed inside the frame, flush with the swing-side wall face, with a small 3 mm gap visible up close at both jambs and the head (nothing sticking out of the wall). In Denah, the door leaf line + 90° swing arc appear exactly as before.
2. **M2 — Older saved document:**
   - Open an older `.bomc` file saved before this change that contains a door.
   - Inspect it before editing, then make any edit to that module (e.g., move a window or tweak an opening).
   - **Expected:** Before editing, the saved door stays open as originally baked and the module remains editable (`ok`). After editing that module, the module re-bakes and the door closes in 3D.

### Optional non-binding ideas
- Try both `swing.side: "left"` and `"right"` on the same wall to verify which wall face the leaf sits flush against.
- Try opening a newly saved `.bomc` file in Sibambo Rooms or Benchmark to see the closed door there too.

### How to report
Share a **screenshot** of the closed 3D door (plus Denah if useful) and, if tested with your MCP client, the **session ID** from `outputs/mcp-sessions/` (along with pass/fail notes for M1 and M2).
