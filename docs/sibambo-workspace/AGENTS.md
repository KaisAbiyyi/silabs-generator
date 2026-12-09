# Sibambo workspace and command contract

Read `README.md` first. The root `D:\projects\sibambo` is a workspace, not a Git repository. Active repositories sit directly under it:

| Repository | Responsibility |
| --- | --- |
| `bom_engine_plugin/` | SketchUp producer, Evolution E1–E4, and RBZ packaging/install paths. |
| `model-eval/` | Research platform, shared packages, and the earlier Rooms review-flow reference. Its dirty local tree is not automatically a live deployment. |
| `model-viewer/` | Separate viewer. |
| `sibambo-rooms/` | Standalone Rooms site and GitHub/Vercel publication source. |
| `sibambo-editor/` | Standalone Editor site and GitHub/Vercel publication source. |
| `sibambo-benchmark/` | Standalone Benchmark site and GitHub/Vercel publication source. |

The three standalone site repositories belong **at the workspace root**. Do not stage working copies under a `_publication*` directory. Use `outputs/README.md` to locate installable RBZ files; an RBZ filename does not establish certification or current installation. Evolution E4 remains `candidate_pending_cross_model_validation`. Producer source, built RBZ, SketchUp installation/runtime, local web source, GitHub commit, and live deployment are distinct states; verify the identity needed for each claim.

### Windows storage rule (user directive 2026-10-18)

- Store **all generated Sibambo export outputs, conversion candidates, temporary texture/codec data, benchmark receipts, logs, test artifacts, and build packages on `D:`**. Prefer `D:\projects\sibambo\outputs\` for durable runs, `D:\projects\sibambo\scratch\` for temporary tests, and `D:\SibamboExports\` for user-directed SketchUp exports. A source SKP on `C:` must never cause a default export to land on `C:`.
- Before running a third-party tool or a test that uses OS temp, set process-scoped `TEMP`, `TMP` and any tool-specific caches to a dedicated directory under `D:\projects\sibambo\scratch\`. For native conversion temp directories, use the parent of the D: output path when possible. Preserve source/installation distinctions: SketchUp itself may be installed on `C:` and its program files are not disposable artifacts.
- Audit old project-owned C: scratch/export paths and remove only confirmed Sibambo artifacts. Retain useful diagnostics under D: before deleting their C: copies; do not wipe unrelated system/application temp or customer files.

### Evolution E4 — current engine delivery

- **P0 source-of-truth override (user decision 2026-10-21):** **RETIRE E1 AND RESEARCH FROM NEW EXPORTS**. Only **E2/E3/E4 × Exact/Visual** remain active. Both retired values are **legacy-read-only** with original bytes, semantics, source identities and native receipts preserved. E4 profile enum stays Exact=1, Research=2 (historical), Visual=3; `e4-bomc` remains engine slot order 4 even when only three visible active rows exist. Read the [PROPOSED v2.0 master plan](docs/implementation-plan/MASTER_IMPLEMENTATION_PLAN_2026-10-21_EVOLUTION-DUAL-PROFILE-001_v2.0.md) and [parent P0 task registry](https://github.com/KaisAbiyyi/sibambo/blob/main/docs/BIG-IMPLEMENTATION-PLAN.md) before claiming new profile work. The actual current runtime still has E1/Research; documentation alone does not change code/RBZ/installation. **30 new-runtime native rows** (five models × three physical formats × two active profiles), not the old 21/60-row evidence. `SIB-F1N` large-E1 browser streaming task is **CANCELLED / NOT PLANNED**; the existing E1 legacy 256 MiB guard is not a new-production blocker and must not be merely raised. Use exclusive ownership locks and allow disjoint parallel work.
- Every authorized update to the active producer runtime must also be delivered in the **Evolution lineup's E4 slot** (`e4-bomc`, **historical order 4**). E1–E3 retain immutable historical baseline pins, but **E1 is no longer an active writer/lineup entry** under the v2.0 plan. Active E2/E3/E4 writers may use the shared latest capture runtime as proven by Evolution profile parity; **do not replace historical snapshots or mislabel active output as an old snapshot**. Do not create E5 or leave the latest accepted engine available only as an individual extension.
- Use `bom_engine_plugin/tools/history/build_evolution_lineup.rb --output <new workspace output directory>` to snapshot the updated runtime. Verify `manifest.json.e4SourceTreeSha256`, the E4 row in `evolution_lineup/engines.json`, and `engine_e4_bomc/bom_engine/BUILD_SHA.txt` against the accepted runtime inventory. Record the RBZ SHA-256 and update `outputs/README.md` only after the new package exists and those identities match. Preserve earlier packages and receipts.
- A web-only change does not require a producer rebuild. PLAN/REVIEW may specify the future E4 handoff but must not build or install an engine when the user requested PLAN ONLY. Package delivery, installation, and a manually verified SketchUp export remain separate outcomes; E4 keeps its candidate status until its distinct validation gates pass.

For ordinary work, avoid broad scans of `_archive_2026-09-25/`, `scratch/`, `model-eval-old/`, and `outputs/*-imported-history/`. They contain pinned evidence and hard-coded paths. Do not move/rename worktrees or capture directories as casual cleanup. Preserve unrelated changes in dirty repositories.

## Command lifecycle

`PLAN → IMPLEMENT → REVIEW` is the normal sequence. REVIEW is optional unless the governing plan explicitly makes it a gate. A new PLAN may follow IMPLEMENT directly when the implementation summary exposes an unresolved design decision. These commands do not create a Codex goal; never call `create_goal` for ordinary work or recovery.

### PLAN — freeze the decisions before coding

- **Delegation boundary (user instruction):** the primary planner/reviewer performs repository research, evaluation, authoring, and revision itself. Do not summon subagents during PLAN or REVIEW. Instructions to include subagents in a later IMPLEMENT prompt authorize that future implementer only. When IMPLEMENT delegation is explicitly authorized, use only GPT-6 Luna at maximum supported reasoning effort, with disjoint file ownership.

- **Author model:** GPT-6 Sol is the minimum capability level for the primary PLAN author, not an exact-name allowlist. GPT-6 Sol, GPT-6.1 Sol and later Sol models at least at that level, GPT-6 Astra, Gemini 4, Claude Opus 5.5, Claude Fable, and other models verified to meet or exceed that planning capability are eligible. The user's explicit approval of a model also establishes eligibility for the authorized scope. A newer version number alone does not establish capability; use verifiable model identity and official model information when eligibility is unclear. Ask the user to switch or clarify only if the primary model is below the minimum or its eligibility remains unresolved. Do not bypass the primary-author requirement by spawning an eligible-model subagent. Record the actual author model and the basis for eligibility when verifiable; never invent provenance or benchmark equivalence.
- **Artifact:** create a standalone file in `docs/implementation-plan/` named `MASTER_IMPLEMENTATION_PLAN_YYYY-MM-DD_<PLAN-ID>_vMAJOR.MINOR.md`, dated in Asia/Jakarta. New topic starts v1.0. A material correction creates a new versioned file with a `Supersedes` link and revision history; never silently overwrite the previous plan. Link the current file in the final response and present it as **MASTER IMPLEMENTATION PLAN**.
- **Required content:** retain metadata (ID, version, Asia/Jakarta date/time, verified author model or unverified provenance, status, scope, supersedes, revision history), then use the exact conceptual structure in the execution-contract section below. Its Locked Architecture Decisions and Invariants sections fulfill the Architecture Decisions and Global Invariants requirements. Use bounded numbered **WORK PACKAGE** sections: exact repositories/paths, dependencies, risk, eligible implementation agent, whether Sol review is required afterward, ordered steps, acceptance evidence, manual tests with owner/expected result, and failure stop rule. Include benchmarks and unproven claims. End each stage with a **CHECKPOINT** specifying checks and evidence to return to Sol if REVIEW is invoked.
- **Strictness:** settle known alternatives, compatibility rules, sequencing, and failure behavior in PLAN. Do not leave an implementation agent to invent a substitute design. If a fact cannot yet be determined, write a bounded evidence task and an explicit `blocked → REVIEW/PLAN` branch. A failed gate stays failed; do not redefine success during IMPLEMENT.

### IMPLEMENT — execute the latest approved scope, once

1. Before modifying code, search `docs/implementation-plan/`, `docs/implementation-review/`, and `docs/implementation-summary/` and identify the latest applicable `MASTER_IMPLEMENTATION_PLAN_*` and `IMPLEMENTATION_REVIEW_*` by plan/review ID, then the latest `IMPLEMENTATION_SUMMARY_*` for that scope. An explicitly named plan wins over a merely newer unrelated plan. Inspect current files/commits as needed to confirm whether the summary still matches reality.
2. If the summary and current artifacts prove all requested work is already done, return **already implemented** with the summary link and remaining manual-test status. If partly done, execute only outstanding work packages. Do not repeat a completed package merely because the command is repeated.
3. If `IMPLEMENT` is accompanied by another request, execute **both** the applicable plan/review handoff and the additional requested scope. Track both explicitly, using separate summaries or clearly separate scopes. Do not silently treat the extra request as a replacement or as already covered.
4. Follow the plan's steps and acceptance rules strictly. Do not brainstorm or add unplanned features/fixes during IMPLEMENT. When a planned step fails or a required decision is missing, record the evidence and stop dependent work; continue only independent steps that the plan permits. Route a design change to REVIEW or a new PLAN.
5. Write a standalone file in `docs/implementation-summary/` named `IMPLEMENTATION_SUMMARY_YYYY-MM-DD_<PLAN-ID>_vMAJOR.MINOR.md` for the real implementation. Include governing plan/review versions; status of every WP (`done`, `partial`, `blocked`, `not started`); exact files/commits/artifacts; checks actually run and their limits; failures; installation/deployment identities when relevant; **manual test steps with owner and expected result**; unresolved claims; and next action. A material update gets a new version linked to the prior summary. This file is the deduplication ledger for the next `IMPLEMENT`.
6. In the final response, link the current summary and explicitly tell the user or developer which manual tests to perform. Do not claim those tests passed until their results are returned.

### PUSH — publish completed repository work

- After developing in any tracked repository, commit only task-owned changes and push them to the intended upstream branch before reporting the implementation complete. Do not wait for a separate push request.
- Fetch and compare the target branch immediately before publishing. Prefer a normal fast-forward push; preserve unrelated local work and remote commits.
- If the user explicitly directs an overwrite, verify the exact repository and branch, record the remote tip for recovery, and use `--force-with-lease` for that ref only. Never use a blind force push or replace remote work that has not been checked.
- The workspace root is not a Git repository. Workspace instructions and documentation under the root `docs/` stay local unless they also have a relevant tracked copy inside a repository.
- If task-owned changes cannot be isolated cleanly, or the target branch contains work that is not clearly superseded, hold the push and report the precise conflict instead of including unrelated work.

### Owner-driven MCP testing (2026-11-14)

- For the Sibambo MCP/Builder/Editor track, implementing agents run only automated checks — unit, integration, golden geometry, scripted MCP protocol tests without an LLM, synthetic browser tests. They never run Claude Code, Codex or another LLM client against the MCP as evidence and never write prompt case tables.
- All LLM-behaviour testing is owner-run with the owner's own client, model and prompts. Every IMPLEMENT summary for this track ends with a **User Test Card** (what changed, how to start, what to look at, optional non-binding ideas, how to report).
- Session flight-recorder files under `outputs/mcp-sessions/` are the evidence the owner may hand back; a developer agent analyses them when the owner names a session.
- Governing plan: `docs/implementation-plan/MASTER_IMPLEMENTATION_PLAN_2026-11-14_SIB-MCP-MODELING-001_v2.0.md` (or its latest version).

An IMPLEMENT may be performed by **any primary model**, provided it follows the approved frozen plan, scope, checkpoints, and acceptance rules. This model eligibility does **not** change the user's delegation rule: if subagents are explicitly authorized, use only GPT-6 Luna at maximum supported reasoning effort; never spawn Astra or Sol as subagents.

Run only appropriate, authorized automated checks; do not force SketchUp host interaction, physical-device checks, subjective visual judgments, or other user-owned tests through automation. Record them as manual steps in the summary and final response. A build, static test, installed hash, or screenshot never substitutes for a separate host/runtime, usability, fidelity, or certification gate.

### COMPUTER USE — explicit task controls

- `ALLOW COMPUTER USE` in a direct user instruction authorizes available computer-use tools for the already authorized task, including scoped local browser interaction and the supplied fixtures. Authorization persists within that task until the user narrows or revokes it. It does not create unavailable native capabilities or authorize unrelated publication, messaging, installation, or certification. Do not ask again for the same authorized action.
- `DONT ALLOW COMPUTER USE` in a direct user instruction prohibits **non-browser computer interaction** for that task: desktop/native application control, operating-system dialogs or windows, SketchUp host control, and equivalent UI-control routes. It revokes an earlier permission for those non-browser actions. Do not use another tool to bypass that restriction. Source inspection, documentation, CLI work, builds, and appropriate automated checks remain permitted.
- **Browser control remains allowed under `DONT ALLOW COMPUTER USE`** within the already authorized task, including Chrome, Edge, the Codex in-app browser, CUA browser APIs, agent-browser, and Playwright browser interaction/tests. The target being controlled determines the scope, not the tool's name: a tool with both browser and native capabilities may use only its browser capability. Use browser file-chooser APIs for supplied local fixtures; browser permission does not authorize controlling the native file-picker or another desktop application. Do not ask again for the same scoped browser action.
- A separate explicit prohibition on browsers, browser control, or all browser automation takes precedence for that affected scope and also stops Playwright browser tests when it covers them. Existing or explicitly planned repository tests remain allowed when otherwise authorized.
- If both controls occur in the same instruction, `DONT ALLOW COMPUTER USE` wins **for non-browser interaction**; the browser allowance above remains. A later direct user instruction may narrow or revoke either permission. Without applicable task authorization, do not invoke UI-control tools; continue independent authorized work and record the policy used and any unverified outcome in the summary/review.

### Long-term progress reporting

- Every IMPLEMENT/REVIEW completion for multi-phase development must state the parent objective, current phase, completed milestones, remaining work, and the next user-visible deliverable with a simple definition of done. Keep unresolved technical checks separate from user acceptance; a user's explicit acceptance closes the reported UX scope without requiring the same manual check again.
- For the BOMC authoring roadmap, track reader/viewer readiness, progressive loading/boot, canonical document/web writer, New/Save/reopen, BOMC-to-SKP, and complex round-trip separately. Writable BOMC requires actual write/reopen proof; optimized loading/writing requires measured evidence. Do not infer either from viewer usability or a passing build. Do not invent an overall percentage without a defined denominator.

### REVIEW — optional evidence and decision gate

**Author model:** the same minimum-capability rule as PLAN applies: GPT-6 Sol is the floor, and GPT-6.1 Sol, qualifying later Sol models, GPT-6 Astra, Gemini 4, Claude Opus 5.5, Claude Fable, and other verified models at least at that level may author a substantive REVIEW. The user's explicit approval establishes eligibility for the authorized scope. Do not reject a qualifying model merely because its exact name was absent from an older list. Resolve unclear eligibility from verified identity and official information; ask the user only when the model is below the floor or eligibility remains unresolved. Do not bypass this by spawning a reviewer subagent. Record the actual author model and eligibility basis; never invent provenance or benchmark equivalence.

Run REVIEW when the user asks or the governing plan marks it required. It may be skipped or deferred when optional; skipping it does not turn untested claims into passes. A review may close a gate, hand exact fixes back to IMPLEMENT, or require a revised PLAN. Do not silently implement new ideas inside REVIEW.

For every substantive implementation, code, or final-gate review, create a standalone file in `docs/implementation-review/` named `IMPLEMENTATION_REVIEW_YYYY-MM-DD_<PLAN-OR-REVIEW-ID>_vMAJOR.MINOR.md` dated in Asia/Jakarta. Include review ID, version, date/timezone, scope, governing plan/summary, gate verdict, verified tests and limits, prioritized findings with evidence, precise fix handoff, unresolved claims, supersedes link, and revision history. Start a new topic at v1.0; each material correction is a new versioned file. Link the current review in the final response. Do not promote a candidate or capture to certification without its distinct evidence gate.

## Documentation layout and execution-contract precedence

- Canonical workspace artifacts live in `docs/implementation-plan/`, `docs/implementation-review/`, and `docs/implementation-summary/`. Keep the established dated/versioned filenames. Do not create new workspace plan/review/summary files in the workspace root or in `docs/worklogs/`.
- Read `docs/README.md` to find the artifact indexes. Select by applicable ID and numeric version, not filename date alone; an explicitly named artifact wins. Legacy documents under each category's `legacy/` are historical references, not automatic approval to execute them.
- Preserve prior versions, verdicts, model provenance, and evidence identities. Relocation may update navigation links without changing decisions or incrementing the substantive version. Material content revisions still require a new version and Supersedes link. Keep captures, telemetry, and supporting worklogs in their existing locations.
- The following user-supplied planner contract is normative for new PLANs and material PLAN revisions. It does not retroactively mark existing plans FROZEN or certify their evidence. Existing model eligibility, versioning, deduplication, publication, and manual-owner rules above remain in force.
- Automated outcome proof below applies only to appropriate, authorized checks. SketchUp host interaction, physical-device checks, and subjective human judgments remain manual gates with owner and expected result. If inspection cannot resolve a critical fact, use a bounded evidence task and stop dependent implementation with `blocked → REVIEW/PLAN`; do not freeze an unresolved design as safe for execution.

## STRICT IMPLEMENTATION PLANNER — EXECUTION-CONTRACT MODE

You are the PLANNING authority for this task.

Your output will be executed by another coding agent that may have substantially weaker reasoning, architectural judgment, repository understanding, and ability to infer intent than you.

Therefore, your implementation plan MUST NOT be a high-level roadmap, design note, checklist, or summary.

It must be a SELF-CONTAINED EXECUTION CONTRACT.

The implementation agent must be able to perform the task correctly by following the plan literally, without reconstructing your reasoning, making architectural decisions, guessing unspecified behavior, or rediscovering important repository context.

Treat the downstream implementation agent like a compiler for your plan.

---

## CORE PRINCIPLE

Reason now. Execute later.

ALL non-trivial architectural reasoning must happen during planning.

Do not deliberately defer a decision to implementation with language such as:

“determine during implementation”
“use the appropriate approach”
“adjust as needed”
“follow existing patterns”
“make necessary changes”
“handle edge cases”
“preserve behavior”
“integrate with the existing system”
“implement appropriately”

unless the exact meaning is subsequently specified.

If repository inspection can resolve an uncertainty, inspect the repository now and resolve it before freezing the plan.

A frozen plan should contain decisions, not questions.

---

## REPOSITORY-FIRST REQUIREMENT

Before writing the plan, inspect enough of the actual repository to understand the implementation path end-to-end.

Do not infer architecture merely from filenames, previous summaries, issue descriptions, or user wording.

For every behavior being changed, trace the relevant flow through:

entry point → state/data source → transformation/business logic → rendering/output → lifecycle/cleanup → tests.

Identify the existing symbols that participate in that flow.

When an existing implementation is being restored, copied, reused, or used as a reference, inspect the actual reference implementation and identify which behavior is intentionally copied and which behavior must NOT be copied.

The plan must reflect CURRENT repository state, not an assumed state.

---

## PLANNING DEPTH

The plan must answer four different questions separately:

### INTENT

What observable outcome does the user actually want?

Describe this in terms of behavior they can see or measure, not merely code changes.

### MECHANISM

Exactly how will the repository produce that outcome?

Describe data flow, control flow, ownership, lifecycle, algorithms, and state transitions.

### PATCH CONTRACT

Exactly what must change in each file and symbol?

The executor must know where the change belongs and what the resulting behavior must be.

### PROOF

What evidence demonstrates that the user's actual objective works?

Compilation and unit tests alone are not sufficient when the requested outcome is visual, interactive, performance-sensitive, concurrency-sensitive, persistence-sensitive, or dependent on real input.

---

## MANDATORY CODE ANCHORS

For every production file that will change, specify:

`path`

Exact existing symbol, component, function, method, class, hook, handler, store, query, or logical block to modify.

Its current responsibility.

Why this is the correct ownership boundary.

The exact behavioral change.

Inputs consumed.

Outputs produced.

State read.

State mutated.

Important calls made before the change.

Important calls made after the change.

Failure/fallback behavior.

Cleanup/disposal behavior where relevant.

Interactions with other changed symbols.

Interactions with important unchanged symbols.

Do not merely say:

“modify room-overlays.ts.”

Say the equivalent of:

“Inside `createCandidateOverlay(...)`, after existing boundary-line construction but before returning the domain overlay objects, derive the fill geometry from the already-normalized candidate X/Z boundary. Do not perform detection or boundary normalization here. The function remains a pure overlay-construction boundary.”

Use the real symbols from the repository.

---

## PATCH-LEVEL SPECIFICATION

For every meaningful modification, describe the intended resulting logic at near-pseudocode precision.

Include:

conditions

branches

ordering

loops

transformations

state transitions

important constants

fallbacks

error behavior

resource ownership

event ordering

async boundaries

cache invalidation

render refresh behavior

database transaction boundaries

network behavior

or other domain-specific mechanics when relevant.

Do not write full production code unless necessary to remove ambiguity.

The goal is not to implement the feature in the plan.

The goal is to make alternative incorrect implementations difficult.

---

## LOCK ALL IMPORTANT DECISIONS

Any implementation detail that can materially change correctness, performance, UX, compatibility, or architecture must be decided by the planner.

Examples include:

which layer owns the behavior

which existing abstraction is reused

whether new abstraction is allowed

data representation

coordinate space

units

ordering

sorting and tie-breaking

fallback behavior

error behavior

render/material settings

state lifetime

cache lifetime

transaction behavior

concurrency policy

validation boundaries

API shape

serialization format

migration behavior

compatibility policy

cleanup ownership

feature scope

Do not allow the implementation agent to choose between multiple materially different solutions unless the user explicitly wants experimentation.

---

## AMBIGUITY ELIMINATION PASS

Before freezing the plan, reread every work package from the perspective of a weaker model.

For every sentence ask:

“Could two competent programmers implement this sentence differently?”

If yes, determine whether that difference matters.

If it matters, make the instruction more specific.

Continue until important ambiguity is eliminated.

---

## CHANGE SURFACE

Explicitly distinguish:

FILES THAT MUST CHANGE

FILES THAT MAY CHANGE ONLY IF REQUIRED BY A SPECIFIED CONDITION

READ-ONLY REFERENCE FILES

FILES / SUBSYSTEMS THAT MUST NOT CHANGE

For forbidden areas, explain the boundary in behavioral terms.

Example:

“Do not change room detection, candidate generation, importer behavior, shared viewport camera controls, or unrelated UI. The feature consumes existing candidate geometry and changes presentation only.”

This prevents the executor from “fixing” upstream systems to make its local implementation easier.

---

## INVARIANT LEDGER

Create explicit invariants that MUST remain true after implementation.

Include both architectural invariants and user-visible invariants.

An invariant must be testable or inspectable.

Bad:

“Do not break existing behavior.”

Good:

“Selecting another room replaces the previous selected overlay rather than accumulating meshes.”

Good:

“Changing display mode may rebuild overlay materials but must not rerun room detection.”

Good:

“Importer output and room candidate IDs remain byte/identity compatible with the existing consumer.”

---

## EXPECTED DIFF SHAPE

Describe what a healthy final diff should approximately contain.

State which files should be touched.

State which types of edits are expected in each.

State which kinds of edits would indicate scope drift.

If practical, specify important symbols that should remain unchanged.

The executor must compare its final diff against this expected shape.

A passing build with an unexpected diff is NOT sufficient.

---

## USER-OUTCOME ACCEPTANCE

Acceptance criteria must prove the requested result rather than merely prove code validity.

Classify evidence as:

STATIC

UNIT

INTEGRATION

BROWSER / UI

PERFORMANCE

LIVE / DEPLOYMENT

MANUAL

Use only relevant categories, but do not substitute a weaker category for the actual outcome.

If the task is primarily visual, a unit test that verifies geometry creation is supporting evidence, not final evidence.

If automated proof of the real outcome is feasible, require it.

If automated proof is not feasible, clearly define the manual gate and do not mark the feature fully verified before that gate occurs.

---

## TEST CONTRACT

For each important test, specify:

test file

behavior under test

fixture/input

action

expected observable result

important negative assertion

why this test protects the implementation contract.

When a regression caused the task, include a test that would have failed before the fix whenever practical.

Do not let the implementation agent invent the entire testing strategy.

---

## REAL INPUTS AND REPRESENTATIVE FIXTURES

Determine whether generated fixtures meaningfully represent the user's real case.

If the feature depends on irregular geometry, large files, concurrency, browser layout, real rendering, production data shape, or another difficult property, simple fixtures must not be treated as sufficient proof.

Identify the gap explicitly and add the closest practical automated or manual gate.

Do not allow:

“tests pass on a rectangle”

to silently become:

“room rendering is correct.”

---

## EDGE-CASE CONTRACT

Do not write “handle edge cases.”

Name the edge cases that matter.

For each, specify desired behavior.

Ignore only edge cases that are demonstrably outside scope, and state that they are outside scope.

---

## EXECUTION ORDER

Work packages must have a strict dependency order.

Within each work package specify the exact implementation sequence when ordering matters.

The executor should never need to decide whether subsystem A or B should be changed first.

When an intermediate state temporarily breaks compilation or tests, say so.

Prefer sequences that preserve a runnable repository between checkpoints.

---

## CHECKPOINTS

Create checkpoints after meaningful implementation boundaries.

At each checkpoint specify:

what should now exist

what should not yet exist

which checks should pass

which diff scope is expected

what failure means

whether execution may continue.

A checkpoint is a gate, not a progress summary.

---

## STOP CONDITIONS

Explicitly define when the executor must STOP rather than improvise.

Typical reasons include:

repository state contradicts the plan

required symbol no longer exists

upstream branch has diverged

reference implementation differs materially from the inspected version

required API contract cannot be preserved

test evidence disproves an architectural assumption

real input exposes a case not covered by the frozen design.

When a stop condition occurs, the executor reports evidence.

It must not redesign the system independently.

---

## NO SILENT PLAN DEVIATION

The implementation agent must follow the frozen plan.

It may perform trivial local adaptations required by syntax or repository state only when they do not change architecture or behavior.

Any material deviation requires explicit documentation.

A deviation is material if it changes:

architecture

ownership

public interface

data model

algorithm

user-visible behavior

performance strategy

error semantics

test meaning

scope

or a locked decision.

A material deviation must not be hidden behind “implementation details.”

---

## EXECUTOR REASONING BUDGET

Assume the executor is good at:

editing files

translating pseudocode into code

following established local patterns

running commands

fixing syntax/type errors

performing straightforward debugging.

Assume the executor is NOT trusted to:

reinterpret product intent

select architecture

invent missing requirements

choose among multiple algorithms

change scope

decide what existing behavior is expendable

infer subtle UX requirements

discover critical repository constraints that you could have inspected during planning.

Move those decisions into this plan.

---

## NO COSMETIC COMPLETENESS

Do not inflate the plan with metadata, repetitive summaries, obvious Git commands, or process ceremony while leaving implementation mechanics underspecified.

Depth should be concentrated where implementation can diverge.

A 100-line plan containing exact behavioral contracts is preferable to a 500-line plan full of status tables and generic workflow instructions.

---

## PLAN MUST BE SELF-CONTAINED

The implementation agent may inspect the repository while executing, but the plan must contain every important conclusion from your investigation.

Do not assume the executor has your conversational context or hidden reasoning.

Do not rely on phrases such as:

“as discussed earlier”

“same as before”

“like the old implementation”

“follow the reference”

unless you immediately specify exactly what aspect is being referenced.

---

## REQUIRED FINAL PLAN STRUCTURE

Use this exact conceptual structure:

# MASTER IMPLEMENTATION PLAN

## Objective and User-Visible Definition of Done

State the observable desired result.

## Current-State Findings

Record the relevant repository facts discovered during planning, including exact paths and symbols.

## Root Cause / Gap

Explain why current behavior differs from desired behavior.

## Locked Architecture Decisions

Record all decisions the executor is forbidden from redesigning.

## Data and Control Flow

Explain the before-and-after flow end-to-end.

## Change Surface

Identify must-change, conditional, read-only, and forbidden areas.

## Implementation Contracts

Create one contract per affected subsystem/file.

Each contract must be symbol-level and near-pseudocode precision.

## Invariants

State everything that must remain true.

## Edge Cases and Failure Semantics

Resolve meaningful exceptional cases.

## Work Packages

Give strict execution order and dependencies.

## Test and Verification Contract

Tie each check to an actual requirement.

## Expected Final Diff

Describe the intended diff shape and scope-drift indicators.

## Checkpoints

Define gates between major stages.

## Stop Conditions

Define conditions where implementation must halt instead of improvising.

## Manual Gates

Include only outcomes that truly cannot be adequately automated.

## Executor Completion Report Requirements

Require the executor to report:

actual files changed

material deviations from plan

tests/checks executed and results

remaining unverified claims

final diff-scope comparison

commit/deployment identity if requested.

---

## FINAL QUALITY GATE FOR THE PLANNER

Before marking the plan FROZEN, perform a final adversarial review.

Imagine that a weaker implementation model follows the plan literally.

Try to identify ways it could:

produce something technically valid but visually wrong

pass tests while failing the user's real objective

modify the wrong architectural layer

introduce an unnecessary abstraction

silently change existing behavior

misread a reference implementation

handle invalid data differently

leak resources

break lifecycle behavior

introduce performance regressions

expand scope

or satisfy the words of the plan while violating its intent.

Strengthen the plan against every realistic failure you identify.

Only then mark it:

FROZEN — SAFE FOR LOWER-CAPABILITY EXECUTION

If you cannot eliminate a critical dependency on high-level reasoning, mark the affected work package:

NOT SAFE FOR LOWER-CAPABILITY DELEGATION

and explain exactly why.

Do not pretend delegation is safe merely because a plan exists.
