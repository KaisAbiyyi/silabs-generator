# Asal engine 3D di repo ini

SILABS berjalan sendiri: engine 3D, kernel arsitektur dan jembatan agent ada di repo ini.
Kodenya **disalin**, bukan dirancang ulang. Keduanya berlisensi GPL-3.0-only (lihat `LICENSE`).

## Sumber

| Repo | Commit | Isi yang disalin |
|---|---|---|
| `KaisAbiyyi/sibambo-editor` | `04d3828` | `packages/{bomc-document,contracts,e4-import,provenance,scene-runtime,viewport}` → `src/lib/engine/<nama>/`; `apps/editor/src/lib/{arch,authoring,agent}` → `src/lib/engine/{arch,authoring,agent}/`; `apps/editor/src/lib/e4-{admission,import.worker,worker-client}.ts` → `src/lib/engine/e4-import/`; unit test dan fixture kecil → `unit/engine/`; `tooling/testing/generate-arch-validators.ts` → `scripts/` |
| `KaisAbiyyi/sibambo-bomc-builder` | `0887636` | `service/{agent_relay,bridge,stdio_bridge,addon_tools,errors,recorder,brief_reader}.py` → diporting ke TypeScript di `src/lib/server/studio/` dan `scripts/silabs-mcp.mjs`; `service/guide/addon/*.md` → `src/lib/server/studio/guide/`; `tests/interop/goldens` → `unit/engine/fixtures/` |

Yang berubah pada file yang disalin: hanya path import (`@sibambo/*` dan `$lib/*` menjadi path relatif).
Validator `*.validator.generated.js` dibuat ulang dengan `bun run validators`; isinya sama, hanya baris
header yang menunjuk path baru. Selain itu, teks `nextAction` untuk `EDITOR_OFFLINE` dan
`SERVICE_OFFLINE` di `arch/errors.ts` serta kalimat di guide yang menyuruh menyalakan Editor/launcher
ditulis ulang untuk Studio SILABS. Intent test Python Builder (relay, brief reader, recorder, local
calls, protokol) diporting ke `unit/studio/` dan `tests/agent.spec.ts`.

## Yang sengaja tidak dibawa

Toolbar, alat gambar dan pemodelan manual, ModelingPanel, McpPanel, klien draft dan BFF, Auth0/OAuth,
MCP jarak jauh, actor Builder lama, adapter Vercel, dan tooling riset. Di SILABS model hanya diubah
lewat agent.

Modul sumber yang tidak terjangkau dari import graph: `bomc-document/source-envelope.ts`,
`e4-import/progressive-bomc-load.ts`, `agent/agent-link.ts` (WebSocket, diganti SSE),
`mcp/connection.ts`, `authoring/{axis-drag,dimensions,inference,model-tools,tools}.ts`.

## Unit test yang tidak dibawa atau dipangkas

| Test | Alasan |
|---|---|
| `agent/agent-link.test.ts` | Transport WebSocket diganti; maksud test diporting ke test link SSE. |
| `agent/page-wiring.test.ts` | Memeriksa halaman Editor yang tidak dibawa. |
| `agent/wp16-house-probe.ts` | Probe pengukuran, bukan test. |
| `agent/wp16-parity.test.ts` | Hanya paritas skema-agent ↔ protokol kernel; paritas tombol UI dibuang. |
| `authoring/{axis-drag,inference,model-tools,tools}.test.ts` | Menguji modul alat gambar yang tidak dibawa. |
| `authoring/model-editing.test.ts` | Satu kasus `parseLength` (input ukuran UI) dibuang. |
| `authoring/push-pull-v2.test.ts` | Satu kasus yang memakai picking `inference` dibuang. |
| `arch/cp5-gates-manifest.test.ts` | Membaca dokumen rencana di workspace Editor. |
| `bomc-document/source-envelope.test.ts` | Modulnya tidak dibawa. |
| `bomc-document/consumer-compatibility.test.ts` | Hanya pembaca di repo ini; salinan Rooms dan Benchmark produk lain. |
| `bomc-document/bmb005-007-consumer-admission.test.ts` | Satu kasus butuh fixture buatan Builder Python di CI (tidak ada). |
| `evidence/ev1–ev3` | Probe riset, hanya jalan dengan env khusus. |
| `editor/*` selain `e4-admission` dan `e4-worker-client` | Menguji UI Editor yang tidak dibawa. |
| `launcher/*` | Launcher Editor diganti; maksudnya diporting ke test registrasi klien SILABS. |
| `mcp/*` | MCP jarak jauh, draft, OIDC. |

Penyesuaian harness yang bukan nilai harapan: path fixture, default env `BMB021_*` ke fixture lokal, dan
`floor-plan-panel.test.ts` menyediakan `customElements` serta `init-operations` versi browser karena
repo ini memakai Svelte 5.60 (sumbernya 5.56).
