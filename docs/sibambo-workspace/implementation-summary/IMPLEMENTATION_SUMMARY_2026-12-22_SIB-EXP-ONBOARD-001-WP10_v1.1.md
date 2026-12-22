# Implementation summary — SIB-EXP-ONBOARD-001 WP-10

| Field | Value |
| --- | --- |
| Date | 2026-12-22 (Asia/Jakarta) |
| Version | v1.1 |
| Supersedes | [v1.0](IMPLEMENTATION_SUMMARY_2026-12-09_SIB-EXP-ONBOARD-001-WP10_v1.0.md) |
| Governing plan | [Plan v1.1](../implementation-plan/MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EXP-ONBOARD-001_v1.1.md), C-A1–C-A3, C-S5, T7–T10, P2 |
| Status | Integrated with main (WP-07) and checked locally on `work/ready/wp-10`. Not pushed. Owner gate ONB-M3 is still open. |
| Commits | merge `2d0f00e40dcb57aaa085449d55389383a33e0217` (main `420c284`); fix and tests `3eafb6098bf7a30715f92f0d391657870d515e64` |

## Changes since v1.0

- Merged main (WP-06 was already in v1.0's branch; this adds WP-07). Ringkasan uses WP-07's serialized `savePesan()` and nine brief sections, with WP-10's launch flow. Order in `start()`: save message, PUT summary, activate, launch. A failed step stops the sequence.
- `README.md` describes the nine-section rating, six personas, `design-brief.md`, **Siapkan**/**Mulai desain**, and the other-agent fallback.
- Fixed a load race: **Pesan untuk arsitek (AI)** is disabled until the brief has loaded, so the loaded value cannot overwrite typed text. **Mulai desain** was already disabled until then. Both stay disabled when loading fails, and the error is shown.
- Tests: new Playwright test for the delayed load; P2 now checks that `design-brief.md` exists for the active brief and starts with `# Brief desain` when the launch request is made; the Cibodas test opens the collapsed other-agent panel before reading the sentence.

Files changed by this update: `README.md`, `src/routes/ringkasan/+page.svelte`, `tests/{story.spec,execute.spec,persona.spec}.ts`, and this summary.

## Checks

- `bun install --frozen-lockfile` — succeeded.
- `bun run check` — 0 errors, 0 warnings.
- `bun test ./unit` — 160 pass, 0 fail (15 files).
- Playwright ran on port 5186 (5176 was reserved for another agent) with temporary, uncommitted configs.
  - Full suite, plain 5186 config: 13 passed, 2 failed. Both failures are P2: the server accepts only Origin port 5176 (D10).
  - `tests/execute.spec.ts` with the browser mapping `localhost:5176` to `127.0.0.1:5186`: 2 passed. Production code unchanged.
  - A single 15/15 run on the committed `playwright.config.ts` (port 5176) has **not** been done.
- The new delayed-load test fails when the `disabled` attribute is removed.
- The `EPERM ... rename owner-story.json.tmp` failure did not occur in these runs. `storage.ts` is not changed by this update.

## Not verified

- A real console launch, login state while signed in (P-C1), per-tool permission prompts, and the agent's first MCP call. No Claude, Codex, or other LLM client was started.
- The fallback sentence is still `read_brief()`, not `read_brief('narrative')`; unchanged from v1.0 and main.

## User Test Card — ONB-M3 (Kais)

**Start.** After this branch is merged, from a fresh boot:

```powershell
cd D:\projects\sibambo\silabs-generator
bun install
bun run dev
```

**Click.**
1. Open `http://127.0.0.1:5176`, then **Siapkan Claude Code dan Editor**. Press **Login** and **Nyalakan Editor** if those rows are red, then **Periksa lagi**.
2. Finish a brief (or **Muat contoh** → `demo-cibodas`) up to **Ringkasan**. Optionally type a **Pesan untuk arsitek**. Press **Mulai desain** (or **Mulai desain sekarang** if you were sent to Siapkan).

**Expect.** All four checks ready; a visible console starting Claude Code in the playground; the page says Claude Code is working and links to the Editor; no per-tool prompt for `sibambo`; the first brief call is `read_brief` with `part: narrative` (needs a Builder that includes WP-08).

**Report.** The brief ID, whether the console opened, whether a permission prompt appeared, and the first MCP call. While signed in, also the exit code of `claude auth status` (leave account details out of the PR) to complete P-C1.
