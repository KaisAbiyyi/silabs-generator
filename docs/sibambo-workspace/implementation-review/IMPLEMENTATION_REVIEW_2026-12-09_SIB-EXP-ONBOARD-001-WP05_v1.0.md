# IMPLEMENTATION REVIEW — SIB-EXP-ONBOARD-001 WP-05 (merge v1.0 prerequisites)

| Field | Value |
|---|---|
| Review ID | SIB-EXP-ONBOARD-001-WP05 |
| Version | v1.0 |
| Date | 2026-12-09 (Asia/Jakarta) |
| Author model | Claude Opus 5.5 (`claude-opus-5-5`) — eligible per AGENTS.md REVIEW author list; acting as reviewer on owner instruction ("you are the reviewer, so please do the WP05") |
| Scope | WP-05 of [MASTER PLAN v1.1](../implementation-plan/MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EXP-ONBOARD-001_v1.1.md): review and merge Builder PR #103, then Editor PR #43 |
| Governing summary | [IMPLEMENTATION_SUMMARY v1.0](../implementation-summary/IMPLEMENTATION_SUMMARY_2026-12-09_SIB-EXP-ONBOARD-001_v1.0.md) |
| Supersedes | — (new topic) |
| Gate verdict | **PASS — CP0 closed.** Both PRs merged. |

## Merges

| Repo | PR | Head reviewed | Merge commit on `work/se-05/full-sync-20261113` |
|---|---|---|---|
| sibambo-bomc-builder | [KaisAbiyyi/sibambo-bomc-builder#103](https://github.com/KaisAbiyyi/sibambo-bomc-builder/pull/103) | `0758d4da8f056125160a188e4aed9338eb91dea4` | `54f50da22df7d9ed60f20ea0a89cbbff18c5647b` |
| sibambo-editor | [KaisAbiyyi/sibambo-editor#43](https://github.com/KaisAbiyyi/sibambo-editor/pull/43) | `02ab3a83b24b950ca185ffcf374f3f9c788ebf66` | `2c4456adad51f73301b0c8f2ed187f495acbdac5` |

Both merges were made with `--match-head-commit`. No rebase was needed; the PRs merged cleanly over Neon's #102 and #42.

## Verified checks

**Builder #103**, on a local merge of `0758d4d` over SE-05 `ff22d61`:
- The four touched test modules ran 33/33 OK.
- The full `python -m unittest discover -s tests` ran **840 tests, OK (6 skipped)** in 498 s.
- CI (channel, cp2, se03 on ubuntu and windows) was green on the head.

**Editor #43**, on a local merge over SE-05 `8b5ad81`, with `SIBAMBO_BUILDER_ROOT` set to Builder `54f50da`:
- Launcher and guide tests (`guide-examples`, `brief-root`, `launcher-cp11`) passed 38/38.
- The full `bun test unit` gave 659 pass, 3 skip, and 1 timeout in `unit/mcp/draft-security.test.ts`. That test hit the 5 s limit under load. Run alone, the file passes 11/11, and #43 does not touch it.
- CI (cp4, cp5, cp10 on both OSes, plus Vercel) was all green on `02ab3a8`.

## Findings

1. **Fixed by reviewer: the cp10 Builder pin was stale.**
   - `.github/workflows/mcp-modeling-wp10.yml` pinned Builder `ca71cba`. That commit has no `brief.md`, so cp10 failed 3 guide tests even after #103 merged.
   - The reviewer pushed `02ab3a8` to the #43 branch. It moves both pins (`EXPECTED_BUILDER_SHA` and the checkout `ref`) to `54f50da`.
   - This is mechanical: the plan already sequences #103 before #43. It is not a design change.
2. **Code review of #103: no defects.**
   - `read_brief` is read-only.
   - The brief id regex plus the `resolve().parent == root` check rejects traversal and symlinked folders.
   - JSON, PNG and active.json reads have size caps.
   - No absolute paths are returned.
   - Errors `BRIEF_UNAVAILABLE` and `BRIEF_INVALID` are documented in `errors.md`.
3. **Code review of #43: no defects.**
   - The brief root defaults to D:, and C: is refused.
   - `SIBAMBO_BRIEF_ROOT` reaches the Claude, Codex and Antigravity registrations.
   - Tests assert the registrations contain no secrets.
4. **Note for v1.1 implementers:** the next guide change (WP-08 `design-process` topic) must also move the cp10 pin to the new Builder merge commit in the same Editor PR.

## Not covered

- No LLM or agent runs (owner-run only).
- No manual Editor or launcher smoke tests. ONB-M3 stays with the owner after WP-10.

## Next

CP0 is closed. WP-06, WP-08, WP-09 and WP-10 are **Ready** and branch from Builder `54f50da` and Editor `2c4456a`. WP-07 still waits on WP-06. Notion tracker rows are updated.

## Revision history

- v1.0 (2026-12-09): initial WP-05 receipt.
