# MASTER IMPLEMENTATION PLAN: SILABS-STANDALONE-001 v1.0

| Field | Value |
|---|---|
| Date | 2026-12-30, Asia/Jakarta |
| Author | Claude Opus 5.6 |
| Status | Approved by Kais in chat (2026-12-30): full migration now, one repo that runs on its own; implementer Sonnet 5.6 (high), chosen by Kais |
| Supersedes | The "embed the Editor" part of WP-33 in SIB-EDITOR-REMAKE-001 v1.3 |
| Target | `silabs-generator`, branch `feat/standalone-studio`, on top of PR 6 |
| Read-only sources | `sibambo-editor` at `04d3828`, `sibambo-bomc-builder` at `0887636` (read with `git show <sha>:<path>` or `git archive <sha>`, never the working tree) |

## Objective and definition of done

A person clones only `silabs-generator`, runs `bun install` and `bun run dev`, fills in the brief, presses **Mulai desain → Claude Code / Antigravity**, and watches the house being built in 3D in the same SILABS tab. No Python, no `sibambo-editor`, no `sibambo-bomc-builder`, no second port, no "Masuk" and no "Hubungkan agent". Only the agent CLI and its account are external.

## Current state

- Geometry, documents and rendering run in the browser tab: `apps/editor/src/lib/arch`, `lib/authoring` (worker + `AuthoringClient`), `lib/agent/agent-host.ts`, `render-view.ts`, and `packages/*`.
- The Python relay (`service/agent_relay.py`, `bridge.py`, `stdio_bridge.py`, `addon_tools.py`) only forwards tool calls and holds no geometry. `read_guide` and `read_brief` are answered locally from `service/guide/addon/*.md` and the brief folder.
- SILABS has onboarding, brief storage, agent probes and launch scripts, and no 3D.

## Locked decisions

- D1 **Copy, do not redesign.** Engine files keep names, logic and public behaviour. Change only import paths, and remove code that is unreachable in SILABS. Put them in `src/lib/engine/{arch,authoring,agent,bomc-document,contracts,e4-import,provenance,scene-runtime,viewport}`; replace `@sibambo/*` with one alias or relative imports. No workspaces, git dependencies or submodules.
- D2 **Not migrated:** Editor toolbars, drawing/modelling UI, ModelingPanel, McpPanel, draft client/BFF, Auth0/OAuth, remote MCP, the legacy Builder actor, Vercel adapter, research tooling. SILABS is a viewer; the owner changes the model through the agent. Copy an authoring file only if the import graph needs it.
- D3 **Tab ↔ server:** server-sent events for calls to the tab, `POST` for results. Reuse the existing token + origin check. No extra port. One primary tab; a newer tab supersedes the older one, which says so and offers "Pakai tab ini". Automatic reconnect with the existing back-off.
- D4 **Agent ↔ server:** a thin stdio MCP server in this repo using the official `@modelcontextprotocol/sdk`, started with the server's own `process.execPath` and an absolute script path, so it works under Node and Bun without a build step (plain `.mjs`). It lists tools and forwards every call over loopback HTTP to SILABS. Address and a random per-start secret live in one private run file that is re-read on each call and never printed or logged. Bind to 127.0.0.1 only; compare the secret in constant time.
- D5 **Relay rules are ported exactly** from `agent_relay.py`, `bridge.py`, `addon_tools.py`, `errors.py`: tool names, descriptions, argument schemas, error codes and shapes, bounded FIFO of 8, one call in flight, 30 s read / 120 s write timeouts, 256 KiB request / 4 MiB result limits, `render_view` returned as an image, superseded and offline behaviour. Texts that tell people to start the Editor or launcher are rewritten for SILABS.
- D6 **MCP server name is `silabs`** (owner machines may still have a global `sibambo` server pointing at the old Python relay). The launch message names the `silabs` server explicitly. The first line of the instructions is adapted to SILABS.
- D7 **Guides** are copied to this repo and served by `read_guide`, with Editor/launcher wording adapted. `read_brief` is ported from `brief_reader.py` with the same bounds and untrusted-data rules.
- D8 **Client registration is automatic.** Before launch the server writes, in the playground, `.mcp.json`, `.claude/settings.json` (merge, never overwrite other keys; enable server `silabs`, allow `mcp__silabs`) and `.agents/mcp_config.json`. No permission-bypass flags. Because the playground is inside the repo, Claude settings also use `claudeMdExcludes` so repository/workspace CLAUDE.md and AGENTS.md files do not steer the design agent.
- D9 **Data folder:** everything defaults to `<repo>/.silabs/` (git-ignored): `briefs`, `playground`, `run`, `sessions`. Exception: if `<repo>/../outputs/silabs-briefs` already exists, briefs stay there so existing briefs are not lost. `SILABS_BRIEF_ROOT` and `SILABS_PLAYGROUND` still override. Defaults are repo-relative, so the C: refusal and `SIBAMBO_ALLOW_ANY_DRIVE` are removed. Never move or delete existing briefs.
- D10 **Route `/studio?brief=<id>[&launch=<agent>]`.** The 3D view fills the page, below a slim header: back link, model name, saved/unsaved, **Simpan**, **Unduh .bomc**, **Buka .bomc**, **Denah** (existing FloorPlanPanel), zoom extents. Orbit, pan, zoom by mouse and touch. A right-hand panel (a drawer below 900 px) shows the connection, **Jeda/Lanjutkan agent**, and recent activity with plain Indonesian names for each tool. It lists tool activity only and does not claim to show the agent's chat.
- D11 **Launch order prevents a race.** Ringkasan saves + activates, then goes to `/studio?...&launch=<agent>`. Studio opens or creates the document, connects, and only then calls the launch endpoint, once; `launch` is then removed from the URL so a reload does not start a second agent. If the CLI, login or registration is not ready, Studio links to `/siapkan` for that agent; `/siapkan` returns to Studio.
- D12 **Saving:** Simpan writes `<brief>/model.bomc` atomically (temporary file + rename, size-limited, validated BOMC header) through a new endpoint; reopening Studio for that brief loads it. Unsaved changes trigger the browser leave warning. No autosave. A failed save keeps the old file and the unsaved state.
- D13 `/siapkan` keeps CLI and login checks for both agents. Editor/relay rows, "Nyalakan Editor", the start-editor endpoint and script, and ports 5175/8765 are removed. `ready` = CLI ok, login not "no", registration written.
- D14 Session recording (JSONL without secrets, picture hashes only) is ported to `.silabs/sessions`.
- D15 **Licence:** the sources are GPL-3.0-only. Copy that LICENSE into the repo and add `docs/ENGINE_ORIGIN.md` listing source repositories, commits and copied folders.

## Invariants

- No runtime or test path, import or command refers to `sibambo-editor`, `sibambo-bomc-builder`, Python, port 5175 or port 8765. Historical text under `docs/` may.
- The same edit input gives the same geometry as the source commits: the migrated golden and unit tests pass with unchanged expected values.
- BOMC files saved by the Editor open in SILABS upright, and files saved by SILABS reopen with equal graph and textures.
- Agent writes stay single-writer and serialised; a committed write is never reported as unchanged.
- 3D code loads only on `/studio`; onboarding pages do not download Three.js.
- Secrets never reach the browser, URLs, logs, recordings or playground files.

## Work order (one commit or more per step; the repo must check green at each)

1. Copy packages + engine + their unit tests and small fixtures. Drop a test only if its subject is not migrated or its fixture is a private/absent model; list every dropped file and reason.
2. Viewer: `/studio` opens a `.bomc`, creates a new document, shows it, saves, reloads.
3. Server hub, stdio MCP server, guide, brief reader, recorder, client registration; tab link using the existing `AgentHost`.
4. Launch flow, `/siapkan`, removal of the Editor launcher, README rewritten (Indonesian, clone-to-run in one repo).
5. Standalone proof, below.

## Verification

- `bun run check`, `bun test ./unit`, `bun run build`, full Playwright suite, once at the end.
- **Scripted MCP end-to-end (no LLM):** a real SDK client starts the real stdio server against the real SILABS server with a real browser on `/studio`: list tools, `read_guide`, `read_brief`, `describe_scene`, `edit_model` creating a small house, `check_model`, `get_floor_plan`, `render_view` (non-blank PNG), `undo`; then save, reload, and compare the model. Also: no tab → `EDITOR_OFFLINE`; wrong secret refused; second tab supersedes; pause → `PAUSED_BY_OWNER` for writes.
- **Production build** passes the same flow at least once (`adapter-node` body limit must allow 4 MiB results).
- **Standalone proof:** `git clone` of the branch into a new folder outside the workspace tree that contains no sibling repositories; `bun install --frozen-lockfile`; run the unit tests and the end-to-end above there.
- Rendered pages are looked at, desktop and 375 px.

## Stop conditions

Stop and report instead of improvising if: a golden value would have to change; a decision above cannot be implemented; or a step needs private models or customer data. Never launch real `claude`/`agy` sessions or call an LLM.

## Manual gate (Kais)

From a clean start: open SILABS only, choose each agent once, and see a house built in Studio.
