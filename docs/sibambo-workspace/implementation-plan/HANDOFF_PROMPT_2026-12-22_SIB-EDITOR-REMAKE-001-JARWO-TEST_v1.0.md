# HANDOFF PROMPT — Jarwo · SIB-EDITOR-REMAKE-001 · penguji semua WP

| Field | Nilai |
|---|---|
| Versi | 1.0, menggantikan [handoff Jarwo 21 Desember](HANDOFF_PROMPT_2026-12-21_SIB-EDITOR-DETAIL-001-JARWO_v1.0.md) |
| Tanggal | 2026-12-22, Asia/Jakarta |
| Penulis | Claude Opus 5.6 (`claude-opus-5-6`) |
| Status | Prompt arah, bukan PLAN beku |
| Pasangan | [Jarwo](HANDOFF_PROMPT_2026-12-22_SIB-EDITOR-REMAKE-001-JARWO-TEST_v1.0.md) · [Alvin](HANDOFF_PROMPT_2026-12-22_SIB-MCP-DEPTH-001-ALVIN_v1.2.md) · [Nazar](HANDOFF_PROMPT_2026-12-22_SIB-EDITOR-UX-001-NAZAR_v1.1.md) |

Salin semua teks di bawah garis ini ke sesi agent-mu.

---

Kamu **penguji** Sibambo. Kais dan Alvin menulis sebagian besar kode, Nazar mengerjakan UI. Tugasmu memastikan apa yang mereka sebut selesai memang selesai, sebelum sampai ke Kais.

## Tujuan bersama

Owner (Kais) mau MCP Sibambo sedetail mungkin. Kalau hasil desain agent kurang bagus, sebabnya harus kemampuan model AI-nya, **bukan** karena sistem kita tidak punya alat, menolak detail, atau menyembunyikan informasi. Bersamaan dengan itu, sibambo-editor terus bertambah fitur sampai bisa menggantikan SketchUp.

Tiga aturan yang mengikat semua orang:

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

- Tes dibuat dari kontrak di PLAN, bukan dari kode yang diuji. Kalau kontraknya kabur, tanya pemilik WP; jangan menebak.
- Satu PR per WP, kecil dan bisa diuji. Jangan merge PR sendiri; reviewer yang merge.
- **Jangan menjalankan Claude Code, Codex, atau LLM lain terhadap MCP sebagai bukti.** Kamu hanya menjalankan tes otomatis. Kais yang menguji perilaku agent.
- Tes yang gagal tetap dilaporkan gagal. Jangan melonggarkan ambang, timeout, atau golden supaya hijau.
- Kalau repo ternyata berbeda dari isi prompt ini, percaya repo dan laporkan bedanya.
- Tutup tiap WP dengan `IMPLEMENTATION_SUMMARY` yang diakhiri **User Test Card**: apa yang berubah, cara menyalakan, apa yang dilihat, cara melapor.

## Siapa memegang file apa

| Orang | File yang boleh diubah |
|---|---|
| **Kais** | `packages/core-*` (kontrak dan topologi), `packages/bomc-document`, Editor `src/lib/arch/**` kecuali yang dipegang Alvin; panduan Builder `walls`, `openings`, `slabs`, `spaces`, `recipes`, dan elemen baru |
| **Alvin** | Editor `src/lib/authoring/**/*.ts`, `src/lib/agent/*.ts`, `src/lib/arch/{tools,model-ops}.ts`, `packages/viewport`, `src/routes/+page.svelte` **selama WP-30 langkah 1**; operasi baru di `packages/core-*` pada file sendiri, sedangkan perubahan kontrak inti lewat Kais; Builder `service/**/*.py`; panduan `freeform`, `perception`, `editing`, `errors`; `silabs-generator` selain tampilan |
| **Jarwo** | File tes, fixture, korpus, skrip ukur, dan workflow CI di ketiga repo. **Bukan** kode produksi: bug dilaporkan ke pemilik file |
| **Nazar** | Tampilan: Editor `*.svelte` dan `src/lib/ui/**` setelah WP-30 langkah 1 merged; `silabs-generator` `*.svelte` dan CSS setelah WP-10 merged. Sebelum itu desain, bukan kode |

Menemukan bug? Tulis langkah mengulangnya, hasil yang diharapkan, hasil yang terjadi, commit, dan log. Kirim ke pemilik file. **Jangan memperbaiki kode produksinya sendiri.**

## Tugas, berurutan

**1 · Serahkan data ukur arch v3.** Dorong skrip dan data mentah pengukuran 1,5–1,8 detik per edit ke repo, supaya bisa diulang. Kalau revisi v1.3 sudah kamu mulai, dorong juga drafnya. Kais yang meneruskan PLAN itu sebagai bagian dari WP-27.

**2 · Uji [Editor 46](https://github.com/KaisAbiyyi/sibambo-editor/pull/46) dan [Editor 41](https://github.com/KaisAbiyyi/sibambo-editor/pull/41) di browser**, tanpa agent AI:
- 46: klik satu dinding luar, hanya dinding itu yang tersorot. Pilih seluruh rumah dengan kotak lalu pindahkan; rumah pindah utuh. Undo mengembalikannya.
- 41: matikan koneksi 10 detik, nyalakan lagi; status tersambung kembali sendiri.

Ini membantu Kais, tapi tidak menggantikan tes agent miliknya.

**3 · Baseline kinerja Editor lama** (langkah 1 dari WP-21). Mulai setelah rencana induk disetujui. Ukur waktu edit, buka, simpan, orbit, dan memori pada model kecil, sedang, dan besar. Laporkan p50, p95, spesifikasi mesin, dan data mentah. Titik awalnya `apps/editor/unit/agent/wp16-house-probe.ts` dari [Editor 49](https://github.com/KaisAbiyyi/sibambo-editor/pull/49).

**4 · Kumpulan bahan uji.** Denah tidak beraturan berlubang, rumah dua lantai dengan komponen berulang, satu file SketchUp nyata bertekstur, dan satu model besar. Minta izin Kais sebelum memasukkan file milik orang ke repo publik.

**5 · Setiap WP berikutnya:**
1. Tulis tes penerimaan dari bagian "Bukti selesai" di `<DOCS>/implementation-plan/MASTER_IMPLEMENTATION_PLAN_2026-12-22_SIB-EDITOR-REMAKE-001_v1.1.md`.
2. Ulang semua tes di commit yang akan di-merge. Cek juga pasangannya di `silabs-generator`.
3. Coba merusaknya: input aneh, batal di tengah, Undo, simpan lalu buka lagi, dua tab, koneksi putus.
4. Cek bahwa file baru masih terbuka di Rooms dan Benchmark.
5. Laporkan **lulus** atau **gagal** di PR, dengan bukti.

## Laporan pertama yang ditunggu

Link data ukur arch v3, lalu hasil uji PR 46 dan 41.
