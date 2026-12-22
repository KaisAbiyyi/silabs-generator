# HANDOFF PROMPT — Alvin · SIB-MCP-DEPTH-001 · MCP tanpa batas sistem

| Field | Nilai |
|---|---|
| Versi | 1.1, menggantikan [v1.0](HANDOFF_PROMPT_2026-12-21_SIB-MCP-DEPTH-001-ALVIN_v1.0.md) |
| Tanggal | 2026-12-22, Asia/Jakarta |
| Penulis | Claude Opus 5.6 (`claude-opus-5-6`), dari v1.0 oleh Claude Opus 5.5 |
| Status | Prompt arah. **Bukan** PLAN beku; PLAN per WP ditulis penerima dan disetujui Kais. |
| Pasangan | [Jarwo](HANDOFF_PROMPT_2026-12-21_SIB-EDITOR-DETAIL-001-JARWO_v1.0.md) · [Alvin](HANDOFF_PROMPT_2026-12-21_SIB-MCP-DEPTH-001-ALVIN_v1.0.md) · [Nazar](HANDOFF_PROMPT_2026-12-21_SIB-EDITOR-UX-001-NAZAR_v1.0.md) |

Salin semua teks di bawah garis ini ke sesi agent-mu.

---

Kamu mengerjakan **kemampuan agent** di Sibambo: tool MCP, penglihatan agent, dan operasi modeling ala SketchUp yang dipakai bersama oleh agent dan orang. Kamu melanjutkan kerja Alvin di WP-09 dan WP-10.

## Tujuan bersama

Owner (Kais) mau MCP Sibambo sedetail mungkin. Kalau hasil desain agent kurang bagus, sebabnya harus kemampuan model AI-nya, **bukan** karena sistem kita tidak punya alat, menolak detail, atau menyembunyikan informasi. Bersamaan dengan itu, sibambo-editor terus bertambah fitur sampai bisa menggantikan SketchUp.

Tiga aturan yang mengikat ketiga orang:

1. **Setara.** Apa pun yang bisa dilakukan orang di Editor harus bisa dilakukan agent lewat MCP, dan sebaliknya. Fitur baru belum selesai kalau baru ada di satu sisi.
2. **Batas harus terlihat.** Kalau sistem menolak, jawabannya menyebut nama batas, nilai sekarang, nilai maksimum, dan jalan keluarnya. Tidak ada detail yang dibuang diam-diam.
3. **Batas dinaikkan dengan ukuran, bukan tebakan.** Ukur waktu, memori, dan ukuran file dulu.

## Persiapan mesin

- `<WORKSPACE>` = folder berisi `silabs-generator`, `sibambo-bomc-builder`, dan `sibambo-editor` berdampingan. Clone dari `https://github.com/KaisAbiyyi/<nama-repo>.git` bila belum ada, lalu `git fetch origin`.
- `<DOCS>` = `<WORKSPACE>/silabs-generator/docs/sibambo-workspace` pada `main`. Baca `AGENTS.md` di situ sebelum mulai; aturannya mengikat.
- Path `D:\projects\sibambo\...` di dokumen berarti `<WORKSPACE>\...` di mesinmu. Bila workspace tidak di D:, set `SIBAMBO_ALLOW_ANY_DRIVE=1`.
- Kerja di git worktree baru di bawah `<WORKSPACE>/scratch/worktrees/`. Arahkan `TEMP` dan `TMP` ke `<WORKSPACE>/scratch/`.
- Cabang dasar Editor dan Builder: `work/se-05/full-sync-20261113`. Cabang dasar silabs-generator: `main`. Selalu pakai ujung terbaru.

## Aturan kerja

- Desain baru butuh **PLAN** dulu: file `MASTER_IMPLEMENTATION_PLAN_<tanggal>_<ID>_v<versi>.md` dengan struktur wajib di `AGENTS.md`. Model penulis PLAN harus memenuhi syarat di sana. Kode dimulai setelah Kais menyetujui PLAN itu.
- Satu PR per WP, kecil dan bisa diuji. Jangan merge PR sendiri; reviewer yang merge.
- **Jangan menjalankan Claude Code, Codex, atau LLM lain terhadap MCP sebagai bukti.** Kamu hanya menjalankan tes otomatis. Kais yang menguji perilaku agent.
- Tes yang gagal tetap dilaporkan gagal. Jangan melonggarkan ambang, timeout, atau golden supaya hijau.
- Kalau repo ternyata berbeda dari isi prompt ini, percaya repo dan laporkan bedanya.
- Tutup tiap WP dengan `IMPLEMENTATION_SUMMARY` yang diakhiri **User Test Card**: apa yang berubah, cara menyalakan, apa yang dilihat, cara melapor.

## Siapa memegang file apa

| Orang | File yang boleh diubah |
|---|---|
| **Jarwo** | Editor `apps/editor/src/lib/arch/**` kecuali yang dipegang Alvin; panduan Builder `walls`, `openings`, `slabs`, `spaces`, `recipes`, dan topik elemen baru; `src/routes/+page.svelte` **selama WP-19 saja** |
| **Alvin** | Editor `src/lib/authoring/**/*.ts`, `src/lib/agent/*.ts`, `src/lib/arch/{tools,model-ops}.ts`, `packages/viewport`; Builder `service/**/*.py`; panduan `freeform`, `perception`, `editing`, `errors`; `silabs-generator` **selama WP-07 dan WP-10 saja** |
| **Nazar** | Tampilan: Editor `*.svelte` dan `src/lib/ui/**` setelah WP-19 merged; `silabs-generator` `*.svelte` dan CSS setelah WP-10 merged. Sebelum itu Nazar mengerjakan desain, bukan kode |

Butuh perubahan di file orang lain? Tulis kontraknya (nama fungsi, input, output) di PR-mu dan minta pemiliknya. Jangan edit sendiri. `index.md` panduan boleh ditambah satu baris oleh siapa pun yang menambah topik.

## Keadaan sekarang (22 Desember, Editor SE-05 `761b44e`, Builder SE-05 `1b4af7c`)

- Ada 11 tool: `read_guide`, `read_brief`, `describe_scene`, `describe_element`, `query_region`, `measure`, `check_model`, `get_floor_plan`, `edit_model`, `model_ops`, `undo`. Tool berjalan di tab Editor milik owner; Builder hanya meneruskan.
- **Agent tidak bisa melihat model 3D.** Semua bacaan berupa teks atau denah. Keputusan lama A19 melarang keluaran gambar, tapi hanya untuk Fase 1.
- `model_ops` maksimal 32 operasi per panggilan dan 256 KiB per permintaan; `edit_model` maksimal 64 perubahan. `model_ops` menolak menyentuh rumah buatan `edit_model` (`MANAGED_MODULE`).
- Operasi yang ada: rectangle, face loop, push-pull, group/component, erase, transform dengan copy dan array, scale, unique, explode, offset, curve, follow-me, paint warna, tag, aset, guide.
- **Ada tapi tersembunyi:** agent sebenarnya bisa flip (`scale` dengan faktor negatif) dan rotate (`transform` dengan `radial`), tapi panduan `freeform` tidak menjelaskan keduanya. Celah seperti ini juga termasuk batas sistem.
- Belum ada: boolean solid (union, subtract, intersect), intersect faces, tekstur dan posisi UV, soften/smooth edge, sembunyikan dan kunci edge atau face, section plane, dimensi dan teks, dan scene lewat agent.
- Kernel boolean `manifold-3d` sudah terpasang untuk dinding. `packages/viewport/src/renderer-host.ts` sudah bisa menghasilkan PNG dari canvas.
- Inventaris 623 fitur SketchUp sudah diaudit lewat kode: 49 ada, 82 sebagian, 492 belum (`<DOCS>/research/SKETCHUP_FEATURE_INVENTORY_2026-12-22_v2.0.csv`, kolom `target_wp`).
- WP-10 (tombol Execute) lolos review kode dan sudah digabung dengan `main`. Merge-nya menunggu WP-07, yang sekarang juga bagianmu.

## Tugas, berurutan

Rencana induk baru: `<DOCS>/implementation-plan/MASTER_IMPLEMENTATION_PLAN_2026-12-22_SIB-EDITOR-REMAKE-001_v1.0.md`. Statusnya masih PROPOSED. **Langkah 1 sampai 3 boleh mulai sekarang.** Sisanya menunggu persetujuan Kais.

**1 · Review [Editor 46](https://github.com/KaisAbiyyi/sibambo-editor/pull/46)** (WP-01), termasuk commit `98c25d7` buatan reviewer. Push ke `sibambo-bomc-builder` belum kamu punya; minta ke Kais, jangan fork.

**2 · WP-07, lalu WP-10** (langkah 1 dari WP-31).
- Kontraknya sudah beku di PLAN SIB-EXP-ONBOARD-001 v1.1: C-S4, C-S5, dan C-P1, termasuk tes T5 dan T6.
- Perbaiki juga temuan review: `skipStage` di `tahap-2/+page.svelte` harus mengubah `siteFacts` menjadi `skipped`. Tambahkan tesnya.
- Selesai kalau `design-brief.md` tertulis sebelum `active.json`, dan `read_brief('narrative')` bisa membacanya.
- Setelah WP-07 merged, rebase WP-10 dan selesaikan. Tampilannya bagian Nazar.

**3 · Audit batas sistem** (dulu WP-16, sekarang langkah 2 dari WP-31). Hasilnya tabel dan tes, bukan fitur:
- Setiap hal yang membuat agent tidak bisa mewujudkan niatnya: batas jumlah dan ukuran, operasi yang hilang, data yang tak terbaca, kemampuan yang tidak tertulis di panduan, dan error tanpa jalan keluar.
- Per baris: lokasi kode, nilai sekarang, alasan, hasil ukur bila dinaikkan, dan usulan.
- Tes skrip yang membangun rumah besar dan mencatat batas mana yang kena duluan. Tanpa LLM.
- Tabel kesetaraan aksi Editor lawan operasi MCP.
- Hasilnya menjadi masukan inti baru di WP-21. **Jangan menaikkan batas di kode lama**; cukup ukur dan laporkan.

**4 · Setelah rencana disetujui dan CP-B lulus:**

| WP | Isi singkat | Dari WP lama |
|---|---|---|
| WP-23 | Semua alat gambar dan ubah bentuk di kanvas, inference, ketik angka | WP-18 butir 1 dan 5 |
| WP-26 | Viewport cepat, kamera, gaya, bayangan, section, scene, dan `render_view` | WP-17 |
| WP-24 | Solid, permukaan, komponen prosedural, terrain | WP-18 butir 2 |
| WP-31 langkah 3–4 | Tool MCP dibuat dari command registry; hasil model kembali ke SILABS | WP-16 |

Tulis PLAN per WP lebih dulu. Operasi baru dibangun di `packages/core-*`, **bukan** di `authoring/` lama. Tekstur dan UV pindah ke WP-25, dimensi dan teks ke WP-28; keduanya bukan bagianmu lagi.

**Yang berubah dari v1.0:** jangan mulai WP-17 atau WP-18 dengan cara lama. Kerjanya akan dibuang saat inti baru masuk. Pengecualian: dokumentasi flip dan rotate di panduan `freeform` boleh dikerjakan sekarang, karena kemampuannya sudah ada.

**Aturan inti baru:** tanpa `three`, Svelte, atau DOM; perintah dan hasil berupa data dengan JSON Schema; tanpa jam dan angka acak. Alasannya, inti ini nanti dipindah ke Rust. Lengkapnya di D3 rencana induk.

**SILABS ikut maju.** Setiap WP Editor punya pasangan di `silabs-generator` (tabel "Pasangan SILABS"). WP belum selesai kalau pasangannya belum.

**Riset saja:** apakah agent sebaiknya bisa menjalankan skrip di sandbox browser terkunci. Tulis untung, risiko, dan cara menutup risikonya untuk diputuskan Kais.

## Selesai kalau (per operasi baru)

1. Orang memakainya di Editor dan agent memakainya lewat `model_ops`, dengan hasil geometri yang sama.
2. Satu panggilan agent menjadi satu langkah Undo. Gagal di tengah berarti tidak ada yang berubah.
3. Simpan, buka lagi, lalu lanjut mengedit tetap berjalan.
4. Semua id yang dibuat ada di jawaban tool. Agent tidak perlu menebak.
5. Panduan punya contoh yang dijalankan oleh tes, dan error-nya menyebut jalan keluar.

## Berhenti dan lapor kalau

Kamu perlu melemahkan isolasi kredensial add-on, mengirim model keluar dari komputer owner, atau mengubah format BOMC.

## Laporan pertama yang ditunggu

Verdict PR 46, link PR WP-07, lalu tabel audit batas yang diurutkan dari batas yang paling menghambat agent.
